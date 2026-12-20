#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
臺北車站：小小站務員 — 教室區網多房即時雙機對戰伺服器（100% Python 標準函式庫，零外部相依）
支援同一 Wi-Fi 區網同時 15+ 組兩兩（1v1）即時 3D 對戰（30+ 台平板同時連線）。
單機離線遊玩完全不需要啟動本程式；需要雙機即時 PK 時再由老師電腦啟動即可。
"""

import asyncio
import base64
import gzip
import hashlib
import json
import os
import random
import re
import socket
import struct
import sys
import time
from urllib.parse import urlparse

# 教室分享只送出單機版檔案，不開放對戰房間。
SHARE = "--share" in sys.argv
HOST = "0.0.0.0"
PORT = int(os.environ.get("PORT", "8765"))
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
PRESET_ROOMS = [f"{i:02d}" for i in range(1, 16)]  # 預設 01~15 組，也支援自訂房號

# 預先快取靜態檔案（含 gzip 壓縮），確保 30 台平板同時開啟不塞車
STATIC_CACHE = {}


def load_static_files():
    files = {
        "/": ("index.html", "text/html; charset=utf-8"),
        "/index.html": ("index.html", "text/html; charset=utf-8"),
        "/three.min.js": ("three.min.js", "application/javascript; charset=utf-8"),
        "/station-welcome.jpg": ("station-welcome.jpg", "image/jpeg"),
        "/qrcode.js": ("qrcode.js", "application/javascript; charset=utf-8"),
        "/join-game.js": ("join-game.js", "application/javascript; charset=utf-8"),
        "/join-game.css": ("join-game.css", "text/css; charset=utf-8"),
        "/patrol-bank.js": ("patrol-bank.js", "application/javascript; charset=utf-8"),
        "/wings.js": ("wings.js", "application/javascript; charset=utf-8"),
        "/wings.css": ("wings.css", "text/css; charset=utf-8"),
        "/patrol.js": ("patrol.js", "application/javascript; charset=utf-8"),
        "/patrol.css": ("patrol.css", "text/css; charset=utf-8"),
        "/station-cover.png": ("station-cover.png", "image/png"),
        "/practice.js": ("practice.js", "application/javascript; charset=utf-8"),
        "/classroom.js": ("classroom.js", "application/javascript; charset=utf-8"),
        "/classroom.css": ("classroom.css", "text/css; charset=utf-8"),
        "/journal.js": ("journal.js", "application/javascript; charset=utf-8"),
        "/school.js": ("school.js", "application/javascript; charset=utf-8"),
        "/lost.js": ("lost.js", "application/javascript; charset=utf-8"),
        "/school.css": ("school.css", "text/css; charset=utf-8"),
        "/teacher.html": ("teacher.html", "text/html; charset=utf-8"),
        "/station-data.js": ("station-data.js", "application/javascript; charset=utf-8"),
        "/teacher-share.js": ("teacher-share.js", "application/javascript; charset=utf-8"),
        "/teacher.js": ("teacher.js", "application/javascript; charset=utf-8"),
        "/teacher.css": ("teacher.css", "text/css; charset=utf-8"),
        "/voice.js": ("voice.js", "application/javascript; charset=utf-8"),
        "/voice-lines.js": ("voice-lines.js", "application/javascript; charset=utf-8"),
    }
    # 角色語音音檔（voice 資料夾，可有可無）：只收「數字、英文小寫、減號」組成的 .mp3 / .m4a 檔名。
    voice_dir = os.path.join(BASE_DIR, "voice")
    if os.path.isdir(voice_dir):
        for name in sorted(os.listdir(voice_dir)):
            m = re.fullmatch(r"[0-9a-z-]{1,40}\.(mp3|m4a)", name)
            if m:
                files["/voice/" + name] = (os.path.join("voice", name), "audio/mpeg" if m.group(1) == "mp3" else "audio/mp4")
    if SHARE:
        files.pop("/station-cover.png")
    for route, (filename, content_type) in files.items():
        path = os.path.join(BASE_DIR, filename)
        if not os.path.exists(path):
            if SHARE:
                raise FileNotFoundError("請完整解壓縮遊戲資料夾，缺少 " + filename)
            continue
        with open(path, "rb") as f:
            raw = f.read()
        gz = gzip.compress(raw, compresslevel=6)
        etag = f'"{hashlib.md5(raw).hexdigest()}"'
        STATIC_CACHE[route] = {
            "raw": raw,
            "gz": gz,
            "ct": content_type,
            "etag": etag,
            "mtime": os.path.getmtime(path),
            "path": path,
        }


def get_static_entry(route):
    entry = STATIC_CACHE.get(route)
    if not entry:
        return None
    # 若開發期間 index.html 被更新，自動重新讀取
    try:
        mt = os.path.getmtime(entry["path"])
        if mt != entry["mtime"]:
            load_static_files()
            entry = STATIC_CACHE.get(route)
    except OSError:
        pass
    return entry


def get_local_ips():
    ips = []
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))
        primary = s.getsockname()[0]
        s.close()
        if primary and not primary.startswith("127."):
            ips.append(primary)
    except OSError:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if ip and not ip.startswith("127.") and ip not in ips:
                ips.append(ip)
    except OSError:
        pass
    return ips or ["127.0.0.1"]


# =============================================================================
# RFC 6455 Native WebSocket Frame Codec (Zero External Dependencies)
# =============================================================================
def encode_ws_frame(payload: bytes, opcode: int = 0x1) -> bytes:
    header = bytearray([0x80 | (opcode & 0x0F)])
    length = len(payload)
    if length < 126:
        header.append(length)
    elif length < 65536:
        header.append(126)
        header.extend(struct.pack("!H", length))
    else:
        header.append(127)
        header.extend(struct.pack("!Q", length))
    return bytes(header) + payload


async def read_ws_message(reader: asyncio.StreamReader):
    """讀取一個完整的 WebSocket 訊息，處理分片與控制幀。回傳 (opcode, bytes) 或 (None, None)。"""
    fragments = []
    msg_opcode = None
    while True:
        try:
            hdr = await reader.readexactly(2)
        except (asyncio.IncompleteReadError, ConnectionError, OSError):
            return None, None
        b1, b2 = hdr[0], hdr[1]
        fin = (b1 & 0x80) != 0
        opcode = b1 & 0x0F
        masked = (b2 & 0x80) != 0
        length = b2 & 0x7F
        try:
            if length == 126:
                length = struct.unpack("!H", await reader.readexactly(2))[0]
            elif length == 127:
                length = struct.unpack("!Q", await reader.readexactly(8))[0]
            if length > 262144:  # 256 KB 防護上限
                return 0x8, b""
            mask_key = await reader.readexactly(4) if masked else None
            data = await reader.readexactly(length) if length > 0 else b""
        except (asyncio.IncompleteReadError, ConnectionError, OSError):
            return None, None

        if masked and mask_key:
            data = bytes(b ^ mask_key[i & 3] for i, b in enumerate(data))

        if opcode in (0x8, 0x9, 0xA):  # Control frames: close, ping, pong
            return opcode, data

        if opcode != 0x0:
            msg_opcode = opcode
        fragments.append(data)
        if fin:
            return msg_opcode or 0x1, b"".join(fragments)


class ClientConn:
    __slots__ = ("id", "reader", "writer", "room_id", "slot", "name", "closed", "last_pos_ts")

    def __init__(self, cid: int, reader: asyncio.StreamReader, writer: asyncio.StreamWriter):
        self.id = cid
        self.reader = reader
        self.writer = writer
        self.room_id = None
        self.slot = -1
        self.name = "偵探"
        self.closed = False
        self.last_pos_ts = 0.0

    async def send_json(self, obj: dict):
        if self.closed:
            return
        try:
            frame = encode_ws_frame(json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8"), 0x1)
            self.writer.write(frame)
            await self.writer.drain()
        except (ConnectionError, OSError, RuntimeError):
            self.closed = True


class BattleRoom:
    def __init__(self, room_id: str):
        self.room_id = room_id
        self.players = [None, None]  # slot 0 = 藍隊房主, slot 1 = 紅隊挑戰者
        self.stats = [self._empty_stat(0), self._empty_stat(1)]
        self.battle_mode = "grab"  # "grab" (搶拍奪牌) | "race" (同題競速)
        self.status = "waiting"  # "waiting" | "playing" | "finished"
        self.seed = 0
        self.duration = 180
        self.match_start_ts = 0.0
        self.claimed = {}  # key -> owner_slot (for grab mode)
        self.race_done_keys = [set(), set()]
        self.first_finisher = None
        self.total_targets = 0
        self.timer_task = None

    @staticmethod
    def _empty_stat(slot: int):
        return {
            "slot": slot,
            "name": "",
            "connected": False,
            "score": 0,
            "fixed": 0,
            "firstTry": 0,
            "finished": False,
        }

    def player_count(self) -> int:
        return sum(1 for p in self.players if p is not None)

    def snapshot_players(self):
        out = []
        for s in (0, 1):
            st = dict(self.stats[s])
            st["connected"] = self.players[s] is not None
            if self.players[s] is not None:
                st["name"] = self.players[s].name
            out.append(st)
        return out

    def summary(self):
        return {
            "room": self.room_id,
            "count": self.player_count(),
            "status": self.status,
            "battleMode": self.battle_mode,
            "names": [p.name for p in self.players if p is not None],
            "scores": [self.stats[0]["score"], self.stats[1]["score"]],
        }

    async def broadcast(self, obj: dict, exclude_slot: int = -1):
        for s, p in enumerate(self.players):
            if p is not None and s != exclude_slot:
                await p.send_json(obj)

    def cancel_timer(self):
        if self.timer_task and not self.timer_task.done():
            self.timer_task.cancel()
        self.timer_task = None


class BattleHub:
    def __init__(self):
        self.rooms: dict[str, BattleRoom] = {}
        self.all_clients: set[ClientConn] = set()
        self._next_cid = 1
        self._last_lobby_push = 0.0

    def next_client_id(self) -> int:
        cid = self._next_cid
        self._next_cid += 1
        return cid

    def get_or_create_room(self, room_id: str) -> BattleRoom:
        r = self.rooms.get(room_id)
        if r is None:
            r = BattleRoom(room_id)
            self.rooms[room_id] = r
        return r

    def cleanup_room_if_empty(self, room_id: str):
        r = self.rooms.get(room_id)
        if r and r.player_count() == 0:
            r.cancel_timer()
            self.rooms.pop(room_id, None)

    def build_rooms_payload(self):
        room_list = []
        seen = set()
        for rid in PRESET_ROOMS:
            seen.add(rid)
            r = self.rooms.get(rid)
            if r:
                room_list.append(r.summary())
            else:
                room_list.append({
                    "room": rid, "count": 0, "status": "empty",
                    "battleMode": "grab", "names": [], "scores": [0, 0]
                })
        # 也附上非 01~15 的自訂活躍房號
        for rid, r in sorted(self.rooms.items()):
            if rid not in seen and r.player_count() > 0:
                room_list.append(r.summary())
        return {
            "t": "rooms",
            "online": len(self.all_clients),
            "activeRooms": sum(1 for r in self.rooms.values() if r.player_count() > 0),
            "rooms": room_list,
        }

    async def broadcast_lobby_rooms(self):
        payload = self.build_rooms_payload()
        for c in list(self.all_clients):
            if c.room_id is None and not c.closed:
                await c.send_json(payload)

    async def handle_join(self, client: ClientConn, msg: dict):
        raw_room = str(msg.get("room", "")).strip().upper()[:8]
        if not raw_room:
            await client.send_json({"t": "error", "msg": "請輸入或點選房號（例如 01～15）！"})
            return
        if raw_room.isdigit() and len(raw_room) == 1:
            raw_room = f"0{raw_room}"

        name = str(msg.get("name", "")).strip()[:12] or "車站偵探"
        # 先離開舊房間
        if client.room_id is not None:
            await self.handle_leave(client, notify_lobby=False)

        room = self.get_or_create_room(raw_room)
        if room.status == "playing":
            await client.send_json({"t": "error", "msg": f"房號 {raw_room} 正在對戰中（2/2），請換其他房號！"})
            return

        slot = -1
        for s in (0, 1):
            if room.players[s] is None:
                slot = s
                break
        if slot == -1:
            await client.send_json({"t": "error", "msg": f"房號 {raw_room} 已滿（2/2 人），請確認組別或換其他房號！"})
            return

        client.room_id = raw_room
        client.slot = slot
        client.name = name
        room.players[slot] = client
        room.stats[slot] = BattleRoom._empty_stat(slot)
        room.stats[slot]["name"] = name
        room.stats[slot]["connected"] = True
        if slot == 0 and msg.get("battleMode") in ("grab", "race"):
            room.battle_mode = msg["battleMode"]
        if room.status == "finished":
            room.status = "waiting"

        await client.send_json({
            "t": "joined",
            "room": raw_room,
            "slot": slot,
            "battleMode": room.battle_mode,
            "status": room.status,
            "players": room.snapshot_players(),
        })
        await room.broadcast({
            "t": "room_update",
            "room": raw_room,
            "battleMode": room.battle_mode,
            "status": room.status,
            "players": room.snapshot_players(),
        }, exclude_slot=slot)
        await self.broadcast_lobby_rooms()

    async def handle_set_mode(self, client: ClientConn, msg: dict):
        if client.room_id is None or client.slot != 0:
            return
        room = self.rooms.get(client.room_id)
        if not room or room.status == "playing":
            return
        mode = msg.get("battleMode")
        if mode in ("grab", "race"):
            room.battle_mode = mode
            await room.broadcast({
                "t": "room_update",
                "room": room.room_id,
                "battleMode": room.battle_mode,
                "status": room.status,
                "players": room.snapshot_players(),
            })
            await self.broadcast_lobby_rooms()

    async def handle_start_match(self, client: ClientConn, msg: dict):
        if client.room_id is None or client.slot != 0:
            return
        room = self.rooms.get(client.room_id)
        if not room or room.status == "playing":
            return
        if room.player_count() < 2:
            await client.send_json({"t": "error", "msg": "請等待第 2 位偵探加入同房號後再開始！"})
            return

        room.cancel_timer()
        room.status = "playing"
        room.seed = random.randint(100000, 999999)
        room.duration = 180
        room.match_start_ts = time.monotonic()
        room.claimed.clear()
        room.race_done_keys = [set(), set()]
        room.first_finisher = None
        room.total_targets = 0
        for s in (0, 1):
            nm = room.players[s].name if room.players[s] else f"偵探{s+1}"
            room.stats[s] = BattleRoom._empty_stat(s)
            room.stats[s]["name"] = nm
            room.stats[s]["connected"] = True

        await room.broadcast({
            "t": "match_start",
            "room": room.room_id,
            "seed": room.seed,
            "battleMode": room.battle_mode,
            "duration": room.duration,
            "players": room.snapshot_players(),
        })
        room.timer_task = asyncio.create_task(self._room_timeout_guard(room.room_id, room.seed, room.duration + 2))
        await self.broadcast_lobby_rooms()

    async def _room_timeout_guard(self, room_id: str, seed: int, wait_sec: int):
        try:
            await asyncio.sleep(wait_sec)
            room = self.rooms.get(room_id)
            if room and room.status == "playing" and room.seed == seed:
                await self.finish_room_match(room, "timeout")
        except asyncio.CancelledError:
            pass

    async def finish_room_match(self, room: BattleRoom, reason: str):
        if room.status != "playing":
            return
        room.cancel_timer()
        room.status = "finished"
        s0 = room.stats[0]["score"]
        s1 = room.stats[1]["score"]
        if s0 > s1:
            winner = 0
        elif s1 > s0:
            winner = 1
        else:
            f0, f1 = room.stats[0]["fixed"], room.stats[1]["fixed"]
            winner = 0 if f0 > f1 else (1 if f1 > f0 else -1)  # -1 = 平手

        await room.broadcast({
            "t": "match_end",
            "room": room.room_id,
            "reason": reason,
            "winner": winner,
            "battleMode": room.battle_mode,
            "players": room.snapshot_players(),
        })
        await self.broadcast_lobby_rooms()

    async def handle_pos(self, client: ClientConn, msg: dict):
        if client.room_id is None:
            return
        now = time.monotonic()
        if now - client.last_pos_ts < 0.055:  # 節流防護（最高約 18Hz），保護 30 台平板 Wi-Fi 頻寬
            return
        client.last_pos_ts = now
        room = self.rooms.get(client.room_id)
        if not room or room.status != "playing":
            return
        await room.broadcast({
            "t": "opp_pos",
            "slot": client.slot,
            "x": round(float(msg.get("x", 0)), 2),
            "y": round(float(msg.get("y", 1.75)), 2),
            "z": round(float(msg.get("z", 0)), 2),
            "yaw": round(float(msg.get("yaw", 0)), 3),
            "floor": int(msg.get("floor", 1)),
        }, exclude_slot=client.slot)

    async def handle_claim(self, client: ClientConn, msg: dict):
        if client.room_id is None:
            return
        room = self.rooms.get(client.room_id)
        if not room or room.status != "playing":
            return

        key = str(msg.get("key", ""))
        if not key:
            return
        total_targets = int(msg.get("totalTargets", 0))
        if total_targets > 0:
            room.total_targets = total_targets
        gained = max(0, min(1000, int(msg.get("gained", 100))))
        first_try = bool(msg.get("firstTry", False))
        slot = client.slot

        if room.battle_mode == "grab":
            if key in room.claimed:
                await client.send_json({
                    "t": "claim_rejected",
                    "key": key,
                    "ownerSlot": room.claimed[key],
                    "players": room.snapshot_players(),
                })
                return
            room.claimed[key] = slot
            room.stats[slot]["score"] += gained
            room.stats[slot]["fixed"] += 1
            if first_try:
                room.stats[slot]["firstTry"] += 1

            await room.broadcast({
                "t": "claim_ok",
                "key": key,
                "ownerSlot": slot,
                "missionIndex": int(msg.get("missionIndex", -1)),
                "typoId": int(msg.get("typoId", -1)),
                "charIndex": int(msg.get("charIndex", -1)),
                "correctChar": str(msg.get("correctChar", ""))[:2],
                "isClean": bool(msg.get("isClean", False)),
                "gained": gained,
                "players": room.snapshot_players(),
            })
            if room.total_targets > 0 and len(room.claimed) >= room.total_targets:
                await self.finish_room_match(room, "all_cleared")
        else:
            # 同題競速賽：各自獨立作答，先全數完賽者額外 +150 完賽加分
            if key in room.race_done_keys[slot]:
                return
            room.race_done_keys[slot].add(key)
            room.stats[slot]["score"] += gained
            room.stats[slot]["fixed"] += 1
            if first_try:
                room.stats[slot]["firstTry"] += 1

            speed_bonus = 0
            if room.total_targets > 0 and room.stats[slot]["fixed"] >= room.total_targets:
                room.stats[slot]["finished"] = True
                if room.first_finisher is None:
                    room.first_finisher = slot
                    speed_bonus = 150
                    room.stats[slot]["score"] += speed_bonus

            await room.broadcast({
                "t": "score_update",
                "slot": slot,
                "speedBonus": speed_bonus,
                "players": room.snapshot_players(),
            })
            if room.stats[0]["finished"] and room.stats[1]["finished"]:
                await self.finish_room_match(room, "all_cleared")

    async def handle_time_up(self, client: ClientConn):
        if client.room_id is None:
            return
        room = self.rooms.get(client.room_id)
        if not room or room.status != "playing":
            return
        if time.monotonic() - room.match_start_ts >= room.duration - 1.5:
            await self.finish_room_match(room, "timeout")

    async def handle_penalty(self, client: ClientConn, msg: dict):
        if client.room_id is None:
            return
        room = self.rooms.get(client.room_id)
        if not room or room.status != "playing":
            return
        pts = max(0, min(100, int(msg.get("points", 30))))
        slot = client.slot
        room.stats[slot]["score"] = max(0, room.stats[slot]["score"] - pts)
        await room.broadcast({
            "t": "score_update",
            "slot": slot,
            "speedBonus": 0,
            "players": room.snapshot_players(),
        })

    async def handle_leave(self, client: ClientConn, notify_lobby: bool = True):
        rid = client.room_id
        if rid is None:
            return
        slot = client.slot
        client.room_id = None
        client.slot = -1
        room = self.rooms.get(rid)
        if not room:
            return
        if 0 <= slot <= 1 and room.players[slot] is client:
            room.players[slot] = None
            room.stats[slot]["connected"] = False

        was_playing = room.status == "playing"
        if was_playing:
            room.cancel_timer()
            room.status = "waiting"
            await room.broadcast({
                "t": "opp_left",
                "slot": slot,
                "wasPlaying": True,
                "players": room.snapshot_players(),
            })
        else:
            # 若房主(slot 0)在等待大廳離開，自動將 slot 1 遞補為新房主
            if slot == 0 and room.players[1] is not None:
                p1 = room.players[1]
                room.players[0] = p1
                room.players[1] = None
                p1.slot = 0
                room.stats[0] = room.stats[1]
                room.stats[0]["slot"] = 0
                room.stats[1] = BattleRoom._empty_stat(1)
                await p1.send_json({
                    "t": "promoted_host",
                    "room": rid,
                    "slot": 0,
                    "battleMode": room.battle_mode,
                    "players": room.snapshot_players(),
                })
            else:
                await room.broadcast({
                    "t": "room_update",
                    "room": rid,
                    "battleMode": room.battle_mode,
                    "status": room.status,
                    "players": room.snapshot_players(),
                })

        self.cleanup_room_if_empty(rid)
        if notify_lobby:
            await self.broadcast_lobby_rooms()


HUB = BattleHub()


# =============================================================================
# 教室分享（--share）時的成績回傳與名冊同步
#   POST /api/records  學生裝置送回一筆紀錄，附加寫入 records/日期.jsonl，依紀錄編號去重
#   GET  /api/records  教師電腦讀取全部紀錄（只限 127.0.0.1 或 ::1）
#   PUT  /api/roster   教師電腦上傳名冊，存成 records/roster.json（只限 127.0.0.1 或 ::1）
#   GET  /api/roster   學生裝置讀取名冊（只有班級、年級、座號、代號和內部編號）
# =============================================================================
RECORDS_DIR = os.path.join(BASE_DIR, "records")
ROSTER_FILE = os.path.join(RECORDS_DIR, "roster.json")
BODY_LIMIT = 256 * 1024
RECORD_ID = re.compile(r"^[A-Za-z0-9_-]{1,64}$")
LOCAL_PEERS = ("127.0.0.1", "::1", "::ffff:127.0.0.1")
_records = None


def load_records():
    """紀錄編號 → 最後一次收到的內容（一行 JSON）。依日期檔案順序讀，後面的蓋過前面的。"""
    global _records
    if _records is None:
        _records = {}
        if os.path.isdir(RECORDS_DIR):
            for name in sorted(os.listdir(RECORDS_DIR)):
                if not name.endswith(".jsonl"):
                    continue
                try:
                    with open(os.path.join(RECORDS_DIR, name), encoding="utf-8") as f:
                        for line in f:
                            line = line.strip()
                            try:
                                item = json.loads(line) if line else None
                            except ValueError:
                                continue
                            if isinstance(item, dict) and isinstance(item.get("id"), str):
                                _records[item["id"]] = line
                except OSError:
                    continue
    return _records


def check_record(item):
    if not isinstance(item, dict):
        return "紀錄必須是 JSON 物件"
    if not isinstance(item.get("id"), str) or not RECORD_ID.match(item["id"]):
        return "缺少或不正確的紀錄編號"
    if not isinstance(item.get("started", item.get("date")), str):
        return "缺少開始時間"
    tasks = item.get("tasks")
    if not isinstance(tasks, list) or not all(isinstance(t, dict) and isinstance(t.get("questions", []), list) for t in tasks):
        return "缺少作答內容"
    if item.get("student") is not None and not isinstance(item.get("student"), dict):
        return "學生資料格式錯誤"
    return None


def save_record(item):
    """回傳 True 表示新寫入；內容和上次相同就不重複寫。"""
    line = json.dumps(item, ensure_ascii=False, separators=(",", ":"))
    store = load_records()
    if store.get(item["id"]) == line:
        return False
    os.makedirs(RECORDS_DIR, exist_ok=True)
    with open(os.path.join(RECORDS_DIR, time.strftime("%Y-%m-%d") + ".jsonl"), "a", encoding="utf-8") as f:
        f.write(line + "\n")
    store[item["id"]] = line
    return True


def clean_roster(data):
    """只留下班級、年級、座號、代號和內部編號；格式和教師專區的名冊規則相同。"""
    if not isinstance(data, dict) or not isinstance(data.get("classes"), list) or len(data["classes"]) > 60:
        return None
    classes = []
    for c in data["classes"]:
        if not isinstance(c, dict) or not isinstance(c.get("name"), str) or not isinstance(c.get("people"), list):
            return None
        name, g = c["name"].strip(), c.get("g")
        if not name or len(name) > 16 or re.search(r"[<>&]", name) or g not in (0, 1, 2) or len(c["people"]) > 300:
            return None
        people = []
        for p in c["people"]:
            if not isinstance(p, dict):
                return None
            seat, code, pid = p.get("seat"), p.get("code"), p.get("id")
            if not (isinstance(seat, str) and re.fullmatch(r"[1-9]\d{0,2}", seat)):
                return None
            if not (isinstance(code, str) and 0 < len(code) <= 20 and not re.search(r"[<>&\s,，]", code)):
                return None
            if not (isinstance(pid, str) and RECORD_ID.match(pid)):
                return None
            people.append({"seat": seat, "code": code, "id": pid})
        classes.append({"name": name, "g": g, "people": people})
    return {"classroom": data.get("classroom") is True, "classes": classes, "updated": time.strftime("%Y-%m-%d %H:%M")}


def from_localhost(writer, headers):
    """只接受教師電腦本機（127.0.0.1／::1）連線，而且網址也是本機位址。"""
    peer = (writer.get_extra_info("peername") or ("",))[0]
    host = headers.get("host", "").lower()
    host_name = host.rsplit(":", 1)[0] if not host.startswith("[") else host.split("]")[0] + "]"
    return peer in LOCAL_PEERS and host_name in ("127.0.0.1", "localhost", "[::1]")


def same_origin(headers):
    """瀏覽器送來的 Origin 必須和網址相同，避免其他網站替老師送出資料。"""
    origin = headers.get("origin")
    return origin is None or urlparse(origin).netloc.lower() == headers.get("host", "").lower()


async def read_json_body(reader, headers):
    if "application/json" not in headers.get("content-type", "").lower():
        return None, "415 Unsupported Media Type"
    try:
        size = int(headers.get("content-length", ""))
    except ValueError:
        return None, "411 Length Required"
    if size <= 0 or size > BODY_LIMIT:
        return None, "413 Payload Too Large"
    try:
        raw = await asyncio.wait_for(reader.readexactly(size), timeout=15.0)
        return json.loads(raw.decode("utf-8")), None
    except (ValueError, UnicodeDecodeError):
        return None, "400 Bad Request"
    except Exception:
        return None, "408 Request Timeout"


async def send_json(writer, status, obj):
    body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
    await send_http_response(writer, status, "application/json; charset=utf-8", body, ["Cache-Control: no-store"])


async def handle_share_api(method, path, reader, writer, headers):
    """處理分享模式的紀錄與名冊 API；回傳 False 表示不是這些路徑。"""
    if path not in ("/api/records", "/api/roster"):
        return False
    if method in ("POST", "PUT") and not same_origin(headers):
        await send_json(writer, "403 Forbidden", {"ok": False, "error": "來源不符"})
        return True
    if path == "/api/records" and method == "POST":
        item, error = await read_json_body(reader, headers)
        problem = error or check_record(item)
        if problem:
            status = problem if error else "400 Bad Request"
            await send_json(writer, status, {"ok": False, "error": problem})
            return True
        added = save_record(item)
        await send_json(writer, "200 OK", {"ok": True, "id": item["id"], "duplicate": not added})
        return True
    if path == "/api/records" and method == "GET":
        if not from_localhost(writer, headers):
            await send_json(writer, "403 Forbidden", {"ok": False, "error": "只有教師電腦可以讀取全班紀錄"})
            return True
        body = ("[" + ",".join(load_records().values()) + "]").encode("utf-8")
        await send_http_response(writer, "200 OK", "application/json; charset=utf-8", body, ["Cache-Control: no-store"])
        return True
    if path == "/api/roster" and method == "PUT":
        if not from_localhost(writer, headers):
            await send_json(writer, "403 Forbidden", {"ok": False, "error": "只有教師電腦可以上傳名冊"})
            return True
        data, error = await read_json_body(reader, headers)
        roster = None if error else clean_roster(data)
        if roster is None:
            await send_json(writer, error or "400 Bad Request", {"ok": False, "error": "名冊格式不正確"})
            return True
        os.makedirs(RECORDS_DIR, exist_ok=True)
        temp = ROSTER_FILE + ".tmp"
        with open(temp, "w", encoding="utf-8") as f:
            json.dump(roster, f, ensure_ascii=False)
        os.replace(temp, ROSTER_FILE)
        await send_json(writer, "200 OK", {"ok": True, "classes": len(roster["classes"])})
        return True
    if path == "/api/roster" and method == "GET":
        try:
            with open(ROSTER_FILE, "rb") as f:
                body = f.read()
        except OSError:
            await send_json(writer, "404 Not Found", {"ok": False, "error": "教師電腦還沒有上傳名冊"})
            return True
        await send_http_response(writer, "200 OK", "application/json; charset=utf-8", body, ["Cache-Control: no-store"])
        return True
    await send_json(writer, "405 Method Not Allowed", {"ok": False})
    return True


async def send_http_response(writer: asyncio.StreamWriter, status: str, content_type: str, body: bytes, extra_headers=None):
    lines = [
        f"HTTP/1.1 {status}",
        f"Content-Type: {content_type}",
        f"Content-Length: {len(body)}",
        "Connection: close",
    ]
    if extra_headers:
        lines.extend(extra_headers)
    head = ("\r\n".join(lines) + "\r\n\r\n").encode("utf-8")
    writer.write(head + body)
    await writer.drain()


async def handle_connection(reader: asyncio.StreamReader, writer: asyncio.StreamWriter):
    try:
        raw_head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=10.0)
    except Exception:
        writer.close()
        return

    try:
        lines = raw_head.decode("utf-8", errors="replace").split("\r\n")
        req_line = lines[0].split(" ")
        if len(req_line) < 2:
            writer.close()
            return
        method, raw_path = req_line[0], req_line[1]
        path = urlparse(raw_path).path
        headers = {}
        for line in lines[1:]:
            if ":" in line:
                k, v = line.split(":", 1)
                headers[k.strip().lower()] = v.strip()

        # 1) WebSocket 升級（/ws）
        if not SHARE and path == "/ws" and headers.get("upgrade", "").lower() == "websocket":
            ws_key = headers.get("sec-websocket-key", "")
            if not ws_key:
                await send_http_response(writer, "400 Bad Request", "text/plain; charset=utf-8", b"Missing WebSocket key")
                writer.close()
                return
            accept = base64.b64encode(hashlib.sha1((ws_key + WS_GUID).encode("utf-8")).digest()).decode("utf-8")
            handshake = (
                "HTTP/1.1 101 Switching Protocols\r\n"
                "Upgrade: websocket\r\n"
                "Connection: Upgrade\r\n"
                f"Sec-WebSocket-Accept: {accept}\r\n\r\n"
            ).encode("utf-8")
            writer.write(handshake)
            await writer.drain()

            client = ClientConn(HUB.next_client_id(), reader, writer)
            HUB.all_clients.add(client)
            try:
                await client.send_json(HUB.build_rooms_payload())
                while not client.closed:
                    opcode, data = await read_ws_message(reader)
                    if opcode is None or opcode == 0x8:
                        break
                    if opcode == 0x9:  # ping -> pong
                        writer.write(encode_ws_frame(data, 0xA))
                        await writer.drain()
                        continue
                    if opcode != 0x1:
                        continue
                    try:
                        msg = json.loads(data.decode("utf-8"))
                    except Exception:
                        continue
                    mtype = msg.get("t")
                    if mtype == "list_rooms":
                        await client.send_json(HUB.build_rooms_payload())
                    elif mtype == "join":
                        await HUB.handle_join(client, msg)
                    elif mtype == "set_mode":
                        await HUB.handle_set_mode(client, msg)
                    elif mtype == "start_match":
                        await HUB.handle_start_match(client, msg)
                    elif mtype == "pos":
                        await HUB.handle_pos(client, msg)
                    elif mtype == "claim":
                        await HUB.handle_claim(client, msg)
                    elif mtype == "penalty":
                        await HUB.handle_penalty(client, msg)
                    elif mtype == "time_up":
                        await HUB.handle_time_up(client)
                    elif mtype == "leave":
                        await HUB.handle_leave(client)
            finally:
                client.closed = True
                HUB.all_clients.discard(client)
                await HUB.handle_leave(client)
                try:
                    writer.close()
                except Exception:
                    pass
            return

        # 2) HTTP API（區網健康檢查 & 房間狀態總覽）
        if SHARE and method == "GET" and path == "/api/health":
            # 教師電腦用 127.0.0.1 開啟時，首頁和老師頁靠這裡的區網位址產生學生用的 QR Code。
            payload = json.dumps({"ok": True, "lanBattle": False, "share": True, "records": True,
                                  "ips": [SHARE_IP] if SHARE_IP else []}).encode("utf-8")
            await send_http_response(writer, "200 OK", "application/json", payload, ["Cache-Control: no-store"])
            return

        if method == "GET" and path == "/api/health":
            payload = json.dumps({
                "ok": True,
                "lanBattle": True,
                "online": len(HUB.all_clients),
                "activeRooms": sum(1 for r in HUB.rooms.values() if r.player_count() > 0),
                "ips": get_local_ips(),
                "port": PORT,
            }, ensure_ascii=False).encode("utf-8")
            await send_http_response(writer, "200 OK", "application/json; charset=utf-8", payload, ["Cache-Control: no-store"])
            writer.close()
            return

        if SHARE and await handle_share_api(method, path, reader, writer, headers):
            return

        if not SHARE and method == "GET" and path == "/api/rooms":
            payload = json.dumps(HUB.build_rooms_payload(), ensure_ascii=False).encode("utf-8")
            await send_http_response(writer, "200 OK", "application/json; charset=utf-8", payload, ["Cache-Control: no-store"])
            writer.close()
            return

        # 3) 靜態檔案（index.html / three.min.js，支援 gzip 與 ETag 快取）
        if method == "GET":
            entry = get_static_entry(path)
            if entry:
                if headers.get("if-none-match") == entry["etag"]:
                    await send_http_response(writer, "304 Not Modified", entry["ct"], b"", [f"ETag: {entry['etag']}"])
                    writer.close()
                    return
                use_gz = "gzip" in headers.get("accept-encoding", "").lower()
                body = entry["gz"] if use_gz else entry["raw"]
                extra = [
                    f"ETag: {entry['etag']}",
                    "Cache-Control: no-cache", "Vary: Accept-Encoding", "X-Content-Type-Options: nosniff",
                ]
                if use_gz:
                    extra.append("Content-Encoding: gzip")
                await send_http_response(writer, "200 OK", entry["ct"], body, extra)
                writer.close()
                return

        await send_http_response(writer, "404 Not Found", "text/plain; charset=utf-8", b"Not Found")
    except Exception:
        pass
    finally:
        try:
            writer.close()
        except Exception:
            pass


def classroom_ip():
    import ipaddress
    private = tuple(ipaddress.ip_network(net) for net in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"))
    ips = [ip for ip in get_local_ips() if any(ipaddress.ip_address(ip) in net for net in private)]
    if not ips:
        raise OSError("找不到教室區網位址。請先連上教室 Wi-Fi 或校內有線網路。")
    if len(ips) > 1:
        print("請選擇學生裝置可以連到的教室網路。")
        for i, ip in enumerate(ips, 1):
            print(f"  {i}  {ip}")
        while True:
            choice = input("輸入編號，按 Enter 選第一個網路 > ").strip() or "1"
            if choice in [str(i+1) for i in range(len(ips))]:
                return ips[int(choice)-1]
    return ips[0]


SHARE_IP = ""


async def share_game(ip, launch=True):
    import webbrowser
    global SHARE_IP
    if not 1 <= PORT <= 65535:
        raise OSError("PORT 必須為 1 到 65535。")
    for port in range(PORT, min(65536, PORT + 11)):
        try:
            server = await asyncio.start_server(handle_connection, ip, port, backlog=128)
            break
        except OSError:
            if port == min(65535, PORT + 10):
                raise
    port = server.sockets[0].getsockname()[1]
    url = f"http://{ip}:{port}/"
    # 教師電腦改開 127.0.0.1：瀏覽器把它當成安全連線，教師專區可直接使用原生加密。
    # 學生仍用區網網址，終端機和 QR Code 都顯示區網 IP。
    local_server, local_url = None, url
    if not ip.startswith("127."):
        SHARE_IP = ip
        try:
            local_server = await asyncio.start_server(handle_connection, "127.0.0.1", port, backlog=32)
            local_url = f"http://127.0.0.1:{port}/"
        except OSError:
            local_server = None
    async with server:
        print(f"小小站務員　教室分享\n遊戲首頁  {url}", flush=True)
        if local_server:
            print(f"教師電腦  {local_url}（老師頁：{local_url}teacher.html）", flush=True)
        print("請讓學生連上教室網路，點首頁「掃碼遊玩」放大 QR Code。")
        print("本視窗需保持開啟。按 Ctrl+C 或關閉視窗停止分享。", flush=True)
        if launch:
            try:
                webbrowser.open(local_url)
            except (webbrowser.Error, OSError):
                print("請在瀏覽器開啟上方網址。")
        if local_server:
            async with local_server:
                await asyncio.gather(server.serve_forever(), local_server.serve_forever())
        else:
            await server.serve_forever()


async def main():
    load_static_files()
    if SHARE:
        await share_game(classroom_ip())
        return
    server = await asyncio.start_server(handle_connection, HOST, PORT, backlog=128)
    ips = get_local_ips()
    print("=" * 64)
    print("  🚉 臺北車站：小小站務員 — 教室區網多房對戰伺服器已啟動！")
    print("  ✅ 支援同 Wi-Fi 同時 15 組以上兩兩（1v1）即時 3D 對戰")
    print("=" * 64)
    print("  請讓同一個 Wi-Fi 下的平板／電腦開啟以下任一網址：")
    for ip in ips:
        print(f"    👉  http://{ip}:{PORT}")
    print(f"    （本機測試：http://localhost:{PORT}）")
    print("-" * 64)
    print("  💡 若平板連不上，請在 Windows 防火牆跳出提示時點選「允許存取」，")
    print("     並確認所有平板與本電腦連在同一個教室 Wi-Fi（未開啟用戶端隔離）。")
    print("  按 Ctrl + C 可隨時關閉伺服器。")
    print("=" * 64, flush=True)
    async with server:
        await server.serve_forever()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n伺服器已安全關閉。")
    except OSError as error:
        print(f"無法啟動分享。{error}")
        sys.exit(1)

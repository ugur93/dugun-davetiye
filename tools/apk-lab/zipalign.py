"""Align an APK's uncompressed entries, like Android's zipalign tool.

Android maps uncompressed entries straight from the APK, so their data must
start on a 4-byte boundary, and native libraries on a page boundary (16 KB
covers both 4 KB and 16 KB devices).
"""
import struct
import zipfile

ALIGN_EXTRA_ID = 0xD935  # Android's alignment field; apksig keeps the alignment it names
LOCAL = struct.Struct("<4s5H3I2H")
CENTRAL = struct.Struct("<4s6H3I5H2I")
END = struct.Struct("<4s4H2IH")


class AlignError(Exception):
    pass


def alignment_for(name):
    return 16384 if name.startswith("lib/") and name.endswith(".so") else 4


def _data_offset(f, info):
    f.seek(info.header_offset)
    header = f.read(LOCAL.size)
    if len(header) != LOCAL.size or header[:4] != b"PK\x03\x04":
        raise AlignError(f"bad local header for {info.filename}")
    fields = LOCAL.unpack(header)
    return info.header_offset + LOCAL.size + fields[-2] + fields[-1]


def misaligned(path):
    """Names of the stored entries whose data is not aligned."""
    with zipfile.ZipFile(path) as z, open(path, "rb") as f:
        return [i.filename for i in z.infolist()
                if i.compress_type == zipfile.ZIP_STORED and i.file_size
                and _data_offset(f, i) % alignment_for(i.filename)]


def _padding(offset, alignment):
    # id (2) + size (2) + alignment (2) + zeros
    pad = -(offset + 6) % alignment
    return struct.pack("<3H", ALIGN_EXTRA_ID, 2 + pad, alignment) + bytes(pad)


def align(src, dst):
    central = []
    with zipfile.ZipFile(src) as z, open(src, "rb") as f, open(dst, "wb") as out:
        infos = z.infolist()
        if len(infos) >= 0xFFFF:
            raise AlignError("too many files for a non-zip64 APK")
        for i in infos:
            utf8 = i.flag_bits & 0x800
            name = i.orig_filename.encode("utf-8" if utf8 else "cp437")
            flags = i.flag_bits & ~0x8  # sizes go in the header, so no data descriptor
            date = (i.date_time[0] - 1980) << 9 | i.date_time[1] << 5 | i.date_time[2]
            time = i.date_time[3] << 11 | i.date_time[4] << 5 | i.date_time[5] // 2
            offset = out.tell()
            extra = b""
            if i.compress_type == zipfile.ZIP_STORED and i.file_size:
                extra = _padding(offset + LOCAL.size + len(name), alignment_for(i.filename))
            if offset + i.compress_size >= 0xFFFFFFFF:
                raise AlignError("APK is over 4 GB")
            out.write(LOCAL.pack(b"PK\x03\x04", i.extract_version, flags, i.compress_type, time, date,
                                 i.CRC, i.compress_size, i.file_size, len(name), len(extra)))
            out.write(name + extra)
            f.seek(_data_offset(f, i))
            left = i.compress_size
            while left:
                chunk = f.read(min(left, 1 << 20))
                if not chunk:
                    raise AlignError(f"{i.filename} is cut short")
                out.write(chunk)
                left -= len(chunk)
            central.append(CENTRAL.pack(
                b"PK\x01\x02", i.create_version | i.create_system << 8, i.extract_version, flags,
                i.compress_type, time, date, i.CRC, i.compress_size, i.file_size, len(name), 0, 0, 0,
                i.internal_attr, i.external_attr, offset) + name)
        start = out.tell()
        directory = b"".join(central)
        out.write(directory)
        out.write(END.pack(b"PK\x05\x06", 0, 0, len(infos), len(infos), len(directory), start, 0))

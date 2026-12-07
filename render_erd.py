from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


OUT = Path(__file__).with_name("TaskManager.png")
W, H = 2600, 2200
SCALE = 2
BG = "#F5F7FB"
INK = "#202B3C"
MUTED = "#6B778C"
LINE = "#8794A8"
PK = "#7C3AED"
FK = "#0891B2"

image = Image.new("RGB", (W * SCALE, H * SCALE), BG)
draw = ImageDraw.Draw(image)
font_dir = Path("C:/Windows/Fonts")
regular = ImageFont.truetype(str(font_dir / "segoeui.ttf"), 23 * SCALE)
small = ImageFont.truetype(str(font_dir / "segoeui.ttf"), 19 * SCALE)
bold = ImageFont.truetype(str(font_dir / "segoeuib.ttf"), 27 * SCALE)
title_font = ImageFont.truetype(str(font_dir / "segoeuib.ttf"), 48 * SCALE)
subtitle_font = ImageFont.truetype(str(font_dir / "segoeui.ttf"), 24 * SCALE)


def scaled(pt):
    return tuple(int(v * SCALE) for v in pt)


def draw_line(points, fill=LINE, width=3):
    draw.line([scaled(p) for p in points], fill=fill, width=width * SCALE, joint="curve")


def draw_card(name, x, y, width, fields, color):
    header_h, row_h = 58, 46
    height = header_h + row_h * len(fields)
    box = (x * SCALE, y * SCALE, (x + width) * SCALE, (y + height) * SCALE)
    draw.rounded_rectangle(box, radius=14 * SCALE, fill="#FFFFFF", outline="#D8DFE9", width=2 * SCALE)
    draw.rounded_rectangle((box[0], box[1], box[2], box[1] + header_h * SCALE), radius=14 * SCALE, fill=color)
    draw.rectangle((box[0], box[1] + 32 * SCALE, box[2], box[1] + header_h * SCALE), fill=color)
    draw.text((box[0] + 20 * SCALE, box[1] + 12 * SCALE), name, font=bold, fill="#FFFFFF")
    for i, (field, sql_type, key) in enumerate(fields):
        yy = y + header_h + i * row_h
        if key:
            key_color = PK if "PK" in key else FK
            key_text_width = draw.textbbox((0, 0), key, font=small)[2] // SCALE
            key_width = max(48, key_text_width + 16)
            draw.rounded_rectangle(
                ((x + 16) * SCALE, (yy + 8) * SCALE, (x + 16 + key_width) * SCALE, (yy + 34) * SCALE),
                radius=7 * SCALE, fill=key_color,
            )
            draw.text(((x + 24) * SCALE, (yy + 9) * SCALE), key, font=small, fill="#FFFFFF")
            name_x = x + 28 + key_width
        else:
            name_x = x + 20
        draw.text((name_x * SCALE, (yy + 7) * SCALE), field, font=regular, fill=INK)
        type_box = draw.textbbox((0, 0), sql_type, font=small)
        type_w = (type_box[2] - type_box[0]) // SCALE
        draw.text(((x + width - type_w - 18) * SCALE, (yy + 10) * SCALE), sql_type, font=small, fill=MUTED)
    return (x, y, width, height)


def draw_badge(cx, cy, text):
    tw = draw.textbbox((0, 0), text, font=bold)[2] // SCALE
    width = tw + 16
    px, py = cx - width // 2, cy - 17
    draw.rounded_rectangle((px * SCALE, py * SCALE, (px + width) * SCALE, (py + 34) * SCALE), radius=8 * SCALE, fill="#FFFFFF", outline="#D8DFE9", width=2 * SCALE)
    draw.text(((px + 8) * SCALE, (py + 2) * SCALE), text, font=bold, fill=INK)


# Title and key
draw.text((100 * SCALE, 42 * SCALE), "Task Automation Manager - Database ERD", font=title_font, fill=INK)
draw.text((103 * SCALE, 105 * SCALE), "Current schema from schema.sql | PK = primary key | FK = foreign key", font=subtitle_font, fill=MUTED)

# Table positions and columns (types/nullability as declared in schema.sql)
cards = {}
cards["auth_sessions"] = draw_card("auth_sessions", 100, 210, 690, [
    ("token_hash", "CHAR(64)", "PK"),
    ("user_id", "BIGINT", "FK"),
    ("expires_at", "TIMESTAMPTZ", ""),
    ("created_at", "TIMESTAMPTZ", ""),
], "#0F8A9D")
cards["users"] = draw_card("users", 100, 760, 690, [
    ("user_id", "BIGINT", "PK"),
    ("name", "VARCHAR(100)", ""),
    ("email", "VARCHAR(255) UNIQUE", ""),
    ("password_hash", "TEXT", ""),
], "#D14E7A")
cards["fixed_blocks"] = draw_card("fixed_blocks", 100, 1310, 690, [
    ("fixed_block_id", "BIGINT", "PK"),
    ("user_id", "BIGINT", "FK"),
    ("title", "VARCHAR(200)", ""),
    ("category", "VARCHAR(40)", ""),
    ("start_datetime", "TIMESTAMP", ""),
    ("end_datetime", "TIMESTAMP", ""),
    ("repeat_frequency", "VARCHAR(10)", ""),
    ("repeat_days", "SMALLINT[]", ""),
    ("repeat_until", "DATE", "NULL"),
], "#5267C8")
cards["task_series"] = draw_card("task_series", 970, 210, 700, [
    ("task_series_id", "BIGINT", "PK"),
    ("user_id", "BIGINT", "FK"),
    ("title", "VARCHAR(200)", ""),
    ("description", "TEXT", "NULL"),
    ("category", "VARCHAR(40)", ""),
    ("priority", "SMALLINT", ""),
    ("estimated_duration_minutes", "INTEGER", ""),
    ("repeat_frequency", "VARCHAR(10)", ""),
    ("repeat_days", "SMALLINT[]", ""),
    ("starts_at", "TIMESTAMP", ""),
    ("repeat_until", "DATE", "NULL"),
    ("generated_through", "DATE", ""),
    ("is_active", "BOOLEAN", ""),
], "#0F8A9D")
cards["tasks"] = draw_card("tasks", 970, 1050, 700, [
    ("task_id", "BIGINT", "PK"),
    ("user_id", "BIGINT", "FK"),
    ("title", "VARCHAR(200)", ""),
    ("description", "TEXT", "NULL"),
    ("category", "VARCHAR(40)", ""),
    ("priority", "SMALLINT", ""),
    ("deadline", "TIMESTAMP", ""),
    ("estimated_duration_minutes", "INTEGER", ""),
    ("status", "VARCHAR(20)", ""),
    ("task_series_id", "BIGINT", "FK NULL"),
    ("occurrence_date", "DATE", "NULL"),
], "#7546C8")
cards["task_series_skipped_occurrences"] = draw_card("task_series_skipped_occurrences", 1900, 210, 620, [
    ("task_series_id", "BIGINT", "PK/FK"),
    ("occurrence_date", "DATE", "PK"),
], "#0F8A9D")
cards["planned_blocks"] = draw_card("planned_blocks", 1900, 1050, 620, [
    ("planned_block_id", "BIGINT", "PK"),
    ("task_id", "BIGINT", "FK"),
    ("start_datetime", "TIMESTAMP", ""),
    ("end_datetime", "TIMESTAMP", ""),
    ("status", "VARCHAR(20)", ""),
], "#2479C5")

# Orthogonal foreign-key connectors, drawn before the cards would normally sit;
# redraw paths on top with small endpoint markers and cardinality labels.
relations = [
    ([(300, 760), (300, 690), (300, 452)], "1", "N"),  # users -> auth_sessions
    ([(520, 1002), (520, 1135), (50, 1135), (50, 1400), (100, 1400)], "1", "N"), # users -> fixed_blocks
    ([(790, 820), (900, 820), (900, 300), (970, 300)], "1", "N"), # users -> task_series
    ([(790, 930), (890, 930), (890, 1190), (970, 1190)], "1", "N"), # users -> tasks
    ([(1320, 866), (1320, 1050)], "1", "N"), # series -> tasks
    ([(1670, 300), (1900, 300)], "1", "N"), # series -> skipped occurrences
    ([(1670, 1240), (1900, 1240)], "1", "N"), # tasks -> planned blocks
]
for points, one, many in relations:
    draw_line(points, fill="#52637A", width=3)
    start, end = points[0], points[-1]
    draw.ellipse(((start[0]-5)*SCALE, (start[1]-5)*SCALE, (start[0]+5)*SCALE, (start[1]+5)*SCALE), fill="#52637A")
    draw.ellipse(((end[0]-5)*SCALE, (end[1]-5)*SCALE, (end[0]+5)*SCALE, (end[1]+5)*SCALE), fill="#52637A")

# Redraw table cards over the connector lines so the joins appear clean.
for name, args in [
    ("auth_sessions", ("auth_sessions", 100, 210, 690, [("token_hash", "CHAR(64)", "PK"), ("user_id", "BIGINT", "FK"), ("expires_at", "TIMESTAMPTZ", ""), ("created_at", "TIMESTAMPTZ", "")], "#0F8A9D")),
    ("users", ("users", 100, 760, 690, [("user_id", "BIGINT", "PK"), ("name", "VARCHAR(100)", ""), ("email", "VARCHAR(255) UNIQUE", ""), ("password_hash", "TEXT", "")], "#D14E7A")),
    ("fixed_blocks", ("fixed_blocks", 100, 1310, 690, [("fixed_block_id", "BIGINT", "PK"), ("user_id", "BIGINT", "FK"), ("title", "VARCHAR(200)", ""), ("category", "VARCHAR(40)", ""), ("start_datetime", "TIMESTAMP", ""), ("end_datetime", "TIMESTAMP", ""), ("repeat_frequency", "VARCHAR(10)", ""), ("repeat_days", "SMALLINT[]", ""), ("repeat_until", "DATE", "NULL")], "#5267C8")),
    ("task_series", ("task_series", 970, 210, 700, [("task_series_id", "BIGINT", "PK"), ("user_id", "BIGINT", "FK"), ("title", "VARCHAR(200)", ""), ("description", "TEXT", "NULL"), ("category", "VARCHAR(40)", ""), ("priority", "SMALLINT", ""), ("estimated_duration_minutes", "INTEGER", ""), ("repeat_frequency", "VARCHAR(10)", ""), ("repeat_days", "SMALLINT[]", ""), ("starts_at", "TIMESTAMP", ""), ("repeat_until", "DATE", "NULL"), ("generated_through", "DATE", ""), ("is_active", "BOOLEAN", "")], "#0F8A9D")),
    ("tasks", ("tasks", 970, 1050, 700, [("task_id", "BIGINT", "PK"), ("user_id", "BIGINT", "FK"), ("title", "VARCHAR(200)", ""), ("description", "TEXT", "NULL"), ("category", "VARCHAR(40)", ""), ("priority", "SMALLINT", ""), ("deadline", "TIMESTAMP", ""), ("estimated_duration_minutes", "INTEGER", ""), ("status", "VARCHAR(20)", ""), ("task_series_id", "BIGINT", "FK NULL"), ("occurrence_date", "DATE", "NULL")], "#7546C8")),
    ("task_series_skipped_occurrences", ("task_series_skipped_occurrences", 1900, 210, 620, [("task_series_id", "BIGINT", "PK/FK"), ("occurrence_date", "DATE", "PK")], "#0F8A9D")),
    ("planned_blocks", ("planned_blocks", 1900, 1050, 620, [("planned_block_id", "BIGINT", "PK"), ("task_id", "BIGINT", "FK"), ("start_datetime", "TIMESTAMP", ""), ("end_datetime", "TIMESTAMP", ""), ("status", "VARCHAR(20)", "")], "#2479C5")),
]:
    draw_card(*args)

# Cardinality badges are positioned just outside the related table edges.
for cx, cy, label in [
    (325, 735, "1"), (325, 470, "N"),                 # users -> auth_sessions
    (545, 1025, "1"), (75, 1400, "N"),               # users -> fixed_blocks
    (815, 790, "1"), (940, 300, "N"),               # users -> task_series
    (815, 900, "1"), (940, 1190, "N"),              # users -> tasks
    (1345, 880, "1"), (1345, 1030, "N"),            # task_series -> tasks
    (1695, 275, "1"), (1860, 275, "N"),             # series -> skipped occurrences
    (1695, 1215, "1"), (1860, 1215, "N"),           # tasks -> planned blocks
]:
    draw_badge(cx, cy, label)

# Footer notes
draw.text((100 * SCALE, 2025 * SCALE), "Relationships show one-to-many links. FK columns are marked; NULL indicates an optional column.", font=subtitle_font, fill=MUTED)
draw.text((100 * SCALE, 2070 * SCALE), "Constraints: priority 1-3; task and fixed-block categories use the listed category values; planned block status is suggested or accepted.", font=small, fill=MUTED)

image.resize((W, H), Image.Resampling.LANCZOS).save(OUT, format="PNG", optimize=True)
print(f"Wrote {OUT}")

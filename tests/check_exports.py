"""Independently parse CSV and Markdown saved by the browser test."""
import csv
import sys
from pathlib import Path

folder = Path(sys.argv[1])
files = list(folder.glob("*-selected.csv"))
assert files, "No browser exports found"
for file in files:
    with file.open(encoding="utf-8-sig", newline="") as fh:
        rows = list(csv.DictReader(fh))
    assert len(rows) == 3 and len(rows[0]) == 14
    assert [row["file"] for row in rows] == ["01a.mp4", "02b.mp4", "03a.mp4"]
    assert rows[1]["prompt"] == "固定机位等船" and rows[1]["model"] == "模型乙"
    assert [row["selected_version"] for row in rows] == ["A", "B", "A"]
    assert {row["revision"] for row in rows} == {"2"}
    assert sum(int(row["seconds"]) for row in rows) == 12
    assert set(credit for r in rows for credit in r["credits"].split(" / ")) == {"甲", "丙", "丁"}
    md = file.with_name(file.name.replace("selected.csv", "handoff.md")).read_text(encoding="utf-8")
    summary = md.split("## 片尾署名")[1].split("## 最近替换")[0]
    assert all(summary.count("- " + c + " ·") == 1 for c in "甲丙丁")
    assert "乙" not in summary
    assert "02a.mp4 → 02b.mp4" in md and "新增署名 丙（远山组）　移除署名 乙（桥影组）" in md
    print("PASS", file.name, "3 shots / 12 seconds / approved A-B-A / credits / diff")

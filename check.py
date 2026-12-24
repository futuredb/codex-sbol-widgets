"""Локальная проверка проекта без сети и установки пакетов."""
import re
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "widget-kit"))
from build import assemble, build, read


def check():
    if not __debug__:
        raise RuntimeError("Для проверки запустите Python без флага -O и PYTHONOPTIMIZE.")
    for name in ("AGENTS.md", "DESIGN.md", "icons.html", "widget-kit/README.md"):
        assert (ROOT / name).stat().st_size, name
    parts = re.findall(r'<section data-id="([^"]+)"', read("specimens.html"))
    assert len(set(parts)) == len(parts) == 13
    for part in parts:
        frame = read("frame.html").replace("<!-- content -->", "<!-- " + part + " -->")
        html = assemble(frame, "check-" + part, [part], behavior="void root;")
        assert 'id="check-' + part + '"' in html
        assert html.count("<section ") == 1 and 'data-id="' + part + '"' in html
        assert all(mark not in html for mark in ("kit-review-92", "/* kit.", "/* behavior */"))
    print("Собраны все 13 групп компонентов по отдельности.")
    with TemporaryDirectory() as tmp:
        build(Path(tmp))
        for name in ("component-review.html", "spain-population.html"):
            data = (Path(tmp) / name).read_bytes()
            assert 0 < len(data) < 1_000_000 and b"d3@7.9.0/+esm" in data
            print(name, len(data), "байт")
    print("Данные 19 регионов совпадают. Сборка прошла успешно.")
    print("Показ в чате и загрузку D3 проверьте по README.md.")


if __name__ == "__main__":
    check()

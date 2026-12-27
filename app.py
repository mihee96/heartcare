"""심장내과 시술 환자 퇴원교육 챗봇 - Flask 앱.

로컬 개발:  python app.py  ->  http://127.0.0.1:5000
정적 빌드:  python freeze.py  ->  build/ 폴더 (GitHub Pages 배포용)

챗봇 내용은 content/content.json 만 수정하면 됩니다.
"""
import json
from pathlib import Path

from flask import Flask, render_template

BASE_DIR = Path(__file__).resolve().parent
CONTENT_PATH = BASE_DIR / "content" / "content.json"

app = Flask(__name__)


def load_content():
    # 요청마다 다시 읽어서, JSON 수정 후 새로고침만 하면 반영되게 함
    with CONTENT_PATH.open(encoding="utf-8") as f:
        return json.load(f)


@app.route("/")
def index():
    content = load_content()
    return render_template("index.html", content=content, meta=content["meta"])


if __name__ == "__main__":
    app.run(debug=True)

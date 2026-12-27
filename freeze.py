"""Flask 앱을 정적 HTML로 변환 (GitHub Pages 배포용).

python freeze.py  ->  build/index.html, build/static/...
"""
from flask_frozen import Freezer

from app import app

app.config["FREEZER_DESTINATION"] = "build"
# GitHub Pages 주소는 https://<아이디>.github.io/<저장소명>/ 형태라
# 절대경로(/static/...)를 쓰면 깨지므로 상대경로로 생성
app.config["FREEZER_RELATIVE_URLS"] = True
app.config["FREEZER_REMOVE_EXTRA_FILES"] = True

freezer = Freezer(app)

if __name__ == "__main__":
    freezer.freeze()
    print("빌드 완료: build/index.html")

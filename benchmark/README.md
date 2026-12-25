# Как повторить сравнение OCR

Запуск из корня проекта на Mac с Node 25, Python 3.12 и Swift. Нужна системная библиотека Vision. Зависимости и [архив ExpDate](https://felizang.github.io/expdate/index_dataset.html) сохраняются в игнорируемой папке build/ocr. Повторный запуск обновит таблицы и диаграмму. Время зависит от оборудования.

```sh
mkdir -p build/ocr
cp benchmark/package*.json build/ocr/
npm ci --prefix build/ocr --ignore-scripts
python3.12 -m venv build/ocr/venv
build/ocr/venv/bin/pip install -r benchmark/requirements.txt
curl -fL 'https://huggingface.co/datasets/dimun/ExpirationDate/resolve/cc6c8596083fb6b628e839ffe5f4619398906916/Products-Real.zip' -o build/ocr/real.zip
echo '31dff6e0045ab6f4683c9e20b5dd04fedd751c174b681193744a013637e38da6  build/ocr/real.zip' | shasum -a 256 -c -
build/ocr/venv/bin/python benchmark/prepare.py
node benchmark/tesseract.mjs
build/ocr/venv/bin/python benchmark/rapid.py
swiftc benchmark/vision.swift -o build/ocr/vision
build/ocr/vision
node benchmark/score.mjs
build/ocr/venv/bin/python benchmark/prepare.py --validation
build/ocr/venv/bin/python benchmark/rapid.py --validation
node benchmark/validate.mjs
```

В файлах tesseract.json, rapid.json и vision.json остаются полные ответы и время по кадрам. Для вычисления результатов используется общий модуль src/label-dates.mjs. Версия правил для опубликованного сравнения — 7748e88. Методика, происхождение данных и выводы приведены в [отчёте](../docs/ocr.md).

## Повторное чтение и выделение строки

После подготовки обеих групп запустите следующие команды из корня проекта.

```sh
build/ocr/venv/bin/python benchmark/regions.py
node benchmark/browser-ocr.mjs
```

Сценарий сохраняет сравнение в docs/ocr-browser.csv. В первых двух режимах движок получает полный снимок без координат. Только для третьего режима передаётся прямоугольник из разметки.

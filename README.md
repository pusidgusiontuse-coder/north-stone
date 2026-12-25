# North Stone

[Русская версия](https://pusidgusiontuse-coder.github.io/north-stone/?lang=ru) · [English version](https://pusidgusiontuse-coder.github.io/north-stone/en/)

## Портфолио

GitHub Pages отдаёт готовый сайт из корня ветки `main`. Русская страница находится в `index.html`, английская в `en/index.html`. Для локального просмотра запустите `python3 -m http.server 8000` из корня проекта и откройте [localhost](http://localhost:8000/?lang=ru).

- Модели устройств и футболок рендерятся в браузере. После изменений в `src/atelier.js` выполните `npm install` и `npm run build`, затем сохраните в Git исходник и обновлённый `models.js`.
- Снимки сайтов находятся в `assets`. Файлы `d0.jpg`–`d4.jpg` предназначены для компьютера, `m0.jpg`–`m4.jpg` для телефона. У английских снимков есть префикс `en-`. «Север» показан на языке оригинала.
- Тестовые заказы в демо магазина хранятся в памяти вкладки до перезагрузки. Оплата отключена.

## Portfolio

GitHub Pages serves the root of `main`. Run `python3 -m http.server 8000` in the repository root and visit [the English page](http://localhost:8000/en/) to preview locally.

- The device and T-shirt models render in the browser. After editing `src/atelier.js`, run `npm install` and `npm run build`. Commit both the source and the generated `models.js`.
- Desktop and mobile screenshots in `assets` use the prefixes `d` and `m`. English images add `en-`. Sever is shown in its original Russian.
- Store orders are simulated in memory. Reloading clears them. No payments are taken.

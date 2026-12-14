# Лабораторна робота 6

**Тема.** TypeScript і сучасний інструментарій розробника

**Репозиторій** https://github.com/025240-dot/web-online-library

**Опублікована збірка** https://025240-dot.github.io/web-online-library/books.html

## Мета роботи

Перевести клієнтську частину проєкту на TypeScript, налаштувати збірку та інструменти контролю якості коду.

## Виконання роботи

### Збірка Vite

Проєкт переведено на Vite. Сценарії тепер лежать у каталозі `src`, а файли, які потрібні без змін (`books.json` та зображення), перенесено в `public`. Сторінки й стилі лишилися на своїх місцях.

У `vite.config.ts` перелічено всі три HTML-сторінки, бо інакше збиралася б лише `index.html`. Параметр `base: './'` робить шляхи відносними, тому сайт працює на GitHub Pages у підкаталозі.

| Команда        | Що робить                               |
| -------------- | --------------------------------------- |
| `pnpm dev`     | сервер розробки                         |
| `pnpm build`   | перевірка типів і продакшн-збірка       |
| `pnpm preview` | локальний перегляд зібраного сайту      |
| `pnpm check`   | перевірка типів, ESLint і форматування  |
| `pnpm format`  | форматування коду за правилами Prettier |

### Налаштування компілятора

```json
{
	"compilerOptions": {
		"target": "ES2022",
		"lib": ["ES2022", "DOM", "DOM.Iterable"],
		"module": "ESNext",
		"moduleResolution": "bundler",
		"types": ["vite/client"],
		"noEmit": true,
		"skipLibCheck": true,
		"verbatimModuleSyntax": true,
		"erasableSyntaxOnly": true,

		"strict": true,
		"noUnusedLocals": true,
		"noUnusedParameters": true,
		"noImplicitReturns": true,
		"noImplicitOverride": true,
		"noFallthroughCasesInSwitch": true,
		"noUncheckedIndexedAccess": true,
		"noUncheckedSideEffectImports": true,
		"exactOptionalPropertyTypes": true
	},
	"include": ["src", "vite.config.ts"]
}
```

| Параметр                       | Що перевіряє                                              |
| ------------------------------ | --------------------------------------------------------- |
| `strict`                       | забороняє неявний `any` і вимагає враховувати `null`      |
| `noUnusedLocals`               | невикористані змінні                                      |
| `noUnusedParameters`           | невикористані параметри                                   |
| `noImplicitReturns`            | усі гілки функції повертають значення                     |
| `noImplicitOverride`           | перевизначення методу треба позначати явно                |
| `noFallthroughCasesInSwitch`   | пропущений `break` у `switch`                             |
| `noUncheckedIndexedAccess`     | елемент за індексом може бути `undefined`                 |
| `noUncheckedSideEffectImports` | помилку в шляху імпорту без імен                          |
| `exactOptionalPropertyTypes`   | відсутня властивість і значення `undefined` це різні речі |

### Типи предметної області

Типи винесено в каталог `src/types`.

- `Book` описує книгу з усіма її полями.
- `Genre` це об'єднання чотирьох жанрів. Воно виводиться з довідника `GENRE_LABELS`, тому список жанрів записаний лише один раз.
- `LoadState<T>` описує стан завантаження: `loading`, `error` або `success` з даними.
- `Theme` у `theme.ts` приймає значення `light` або `dark`.

Раніше стан каталогу зберігався в кількох змінних (`books`, `isLoaded`). Тепер це одна змінна типу `LoadState<Book[]>`, і дістати книги можна лише тоді, коли стан `success`.

### Перевірка зовнішніх даних

Відповідь `response.json()` записується в змінну типу `unknown`. Функція `parseBooks` з `src/validation/books.ts` перевіряє, що це масив і що кожен елемент має всі поля правильних типів, а жанр є в довіднику. Тип `Book[]` з'являється лише після цієї перевірки. Якщо дані неправильні, користувач бачить повідомлення про помилку з кнопкою «Try again».

Явного `any` та приведення типів через `as` для даних у проєкті немає.

### Помилка, яку знайшов компілятор

Під час перенесення `books.js` у TypeScript у строгому режимі компілятор видав таку помилку:

```text
error TS18047: 'statusText' is possibly 'null'.
```

Вона виникла в цьому коді:

```js
const statusText = document.querySelector('#status-text')

statusText.textContent = message
```

Метод `querySelector` повертає `null`, якщо елемента на сторінці немає. Тоді сценарій упав би під час виконання. Я написала функцію `getElement` у `src/dom.ts`. Вона перевіряє, що елемент існує й має потрібний тип, а інакше кидає зрозумілу помилку.

### Контроль якості

ESLint налаштовано у файлі `eslint.config.js` зі стандартними рекомендованими наборами правил `@eslint/js` та `typescript-eslint`. Пакет `typescript-eslint` потрібен, щоб ESLint розумів TypeScript. Правила Prettier не змінювалися.

Перевірка проходить без помилок і попереджень, а збірка завершується успішно, що показано на рис. 1.

<img width="764" height="928" alt="image" src="https://github.com/user-attachments/assets/a1cd4eab-f173-4cc9-9df1-08585e3a8b20" />

_Рис. 1. Успішна перевірка та збірка_

### Публікація

GitHub Pages тепер публікує не вихідні файли, а результат збірки. Для цього додано сценарій `.github/workflows/deploy.yml`. Після надсилання змін у гілку `main` він встановлює залежності, перевіряє код, збирає проєкт і публікує каталог `dist`.

## Висновки

У цій роботі я перевела проєкт на TypeScript і Vite. Я навчилася описувати типи предметної області, перевіряти дані ззовні перед використанням і налаштовувати ESLint та Prettier. Строгий режим показав місця, де код міг зламатися під час виконання.

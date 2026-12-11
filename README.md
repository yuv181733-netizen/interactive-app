# TaskFlow Interactive App

A ready-to-run React Native + Expo + TypeScript app module for Android, iOS, and Web.

## Features
- Multi-screen navigation: Home, Add Task, Progress
- Controlled form inputs and React state management
- Validation for required task title, minimum title length, and date format
- Dynamic task list, live search, and All / Open / Done filters
- Add, complete, and delete tasks
- Live statistics and category summaries
- Device-local persistence using AsyncStorage
- Responsive layout and keyboard-friendly form

## Requirements
- Node.js LTS
- npm
- Expo Go on a phone (optional)

## Run locally
1. Extract this ZIP.
2. Open the extracted `TaskFlow_Interactive_App` folder in VS Code.
3. Open Terminal > New Terminal.
4. Run:

   ```bash
   npm install
   npx expo start
   ```

5. Use the Expo Go app to scan the QR code, or press `w` in the terminal to open the web version.

## Type check
```bash
npm run typecheck
```

## Project structure
```text
TaskFlow_Interactive_App/
├── App.tsx
├── app.json
├── package.json
├── tsconfig.json
├── README.md
└── src/
    ├── components/
    └── screens/
```

The app uses a simple built-in screen switcher to keep setup easy and avoid extra navigation configuration. All screens and reusable UI pieces are currently in `App.tsx` so it can be copied and run as a single module. The `src` folders are ready for future refactoring.

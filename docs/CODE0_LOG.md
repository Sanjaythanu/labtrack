# Code0 activities (fill in after actually doing each one)

## 1. Understand the application
Prompt: "Explain how a POST /api/loans request flows through this project, and what stops over-issuing."
How it helped:
What I verified (compare with routes.js):
Outcome:

## 2. New feature: change a component's total stock
Prompt: "Add PATCH /api/components/:id to change total stock. Keep available = total - issued units, reject totals below the issued count, stay safe under concurrent loans, and add an edit control in App.jsx."
How it helped:
What I verified (try a total below the issued count; run npm test):
Outcome:

## 3. Testing
Prompt: "Add node:test cases for the new PATCH endpoint in the style of api.test.js."
How it helped:
What I verified (break the rule on purpose and confirm the test fails):
Outcome:

## 4. Code review and debugging
Prompt: "Review routes.js for bugs and race conditions. Explain each before changing anything."
How it helped:
What I verified:
Outcome:

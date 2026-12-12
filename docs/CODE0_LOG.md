# Code0 activities

## 1. Understand the application
Prompt: "Explain how a POST /api/loans request flows through this project, and what stops over-issuing."
How it helped: Code0 traced the request from the React form through api.js and Express to the route and MongoDB, and identified the atomic findOneAndUpdate as what prevents over-issuing.
What I verified: Trying to issue 8 units when only 5 were available was rejected, and npm test passed all 4 tests, including concurrent issuing. Code0 said the UI disables out-of-stock components; it actually leaves them out of the dropdown.
Outcome: I understand the loan flow. A limitation remains: if the server crashes between reducing stock and saving the loan, the count will be wrong.

## 2. New feature: change a component's total stock
Prompt: "Add PATCH /api/components/:id to change total stock. Keep available = total - issued units, reject totals below the issued count, stay safe under concurrent loans, and add an edit control in App.jsx."
How it helped: Code0 planned the change, added the PATCH route as a single atomic update, added the Edit stock button and wrote a test.
What I verified: With 2 units issued, changing the total from 5 to 10 showed 8 of 10, and changing it to 1 was rejected. npm test passed all 5 tests.
Outcome: A component's total stock can now be edited without going below the number of issued units.

## 3. Testing
Prompt: "Add node:test cases for the new PATCH endpoint in the style of api.test.js."
How it helped: Code0 had already covered most cases, so it added only the missing ones: a text value for total (rejected with 400) and a total exactly equal to the issued units (allowed, leaving zero available).
What I verified: I changed $lte to $gte in routes.js on purpose and the stock test failed. After restoring it, all 5 tests passed.
Outcome: The tests detect when the stock rule is broken.

## 4. Code review and debugging
Prompt: "Review routes.js for bugs and race conditions. Explain each before changing anything."
How it helped:
What I verified:
Outcome:
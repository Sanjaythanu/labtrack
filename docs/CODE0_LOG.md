# Code0 activities

## 1. Understand the application
Prompt: "Explain how a POST /api/loans request flows through this project, and what stops over-issuing."
How it helped: Code0 traced the request from the React form through api.js and Express to the route and MongoDB, and identified the atomic findOneAndUpdate as what prevents over-issuing.
What I verified: Issuing 8 units when only 5 were available was rejected, and npm test passed. Code0 said the UI disables out-of-stock components; it actually leaves them out of the dropdown.
Outcome: I understand the loan flow.

## 2. New feature: change a component's total stock
Prompt: "Add PATCH /api/components/:id to change total stock..."
How it helped: Code0 added the route as a single atomic update, the Edit stock button and a test.
What I verified: With 2 units issued, changing the total from 5 to 10 showed 8 of 10, and changing it to 1 was rejected.
Outcome: Total stock can be edited without going below the issued units.

## 3. Testing
Prompt: "Add node:test cases for PATCH /api/components/:id..."
How it helped: Code0 added the missing cases: a text value for total, and a total equal to the issued units.
What I verified: I changed $lte to $gte in routes.js on purpose and the stock test failed. After restoring it, the tests passed.
Outcome: The tests detect when the stock rule is broken.

## 4. Code review and debugging
Prompt: "Review server/src/routes.js for bugs and race conditions..."
How it helped: Code0 found that a component could be deleted while it was being issued, and two partial-failure risks in issue and return. It then fixed the delete race and added a test.
What I verified: npm test passed all 6 tests, including the concurrent delete and issue case.
Outcome: The delete race is fixed. The other two risks are listed in the README as known limitations.
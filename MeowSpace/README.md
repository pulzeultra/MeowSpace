# 🐱 MeowSpace – Cat Social Network

A cat-themed social networking web application built with HTML, CSS and JavaScript, featuring user accounts, social interactions, posts, photo uploads and private messaging.

MeowSpace is a frontend development project that also serves as a practical environment for developing and demonstrating end-to-end software testing using Playwright and TypeScript.

---

## 📌 About the Project

MeowSpace is a fictional social network where users can create profiles, share posts, interact with other cats, follow accounts and exchange private messages.

The application includes both regular member and administrator functionality. It runs entirely in the browser and uses `localStorage` for browser-side data persistence.

The project has two main objectives:

1. Develop a feature-rich frontend web application.
2. Build an automated Playwright test suite to verify its functionality through realistic user interactions.

---

## ✨ Application Features

### 👤 User Accounts and Profiles
- Member and administrator accounts.
- Login and logout functionality.
- Account-specific profile information.
- Edit profile functionality.
- Customisable cat names, biographies and avatar emojis.
- Different user roles and role identification.
- Persistent browser-side application data.

### 📝 Posts and Social Interactions
- Create and publish posts.
- Multiple post types:
  - Stories
  - Photos
  - Questions
- Public and private posts.
- Delete existing posts.
- Like and unlike posts.
- Comment on posts.
- Attach photos to comments.
- Upload photos to new posts.
- Filter posts by type.

### 🐾 Cat Profiles and Following
- Browse cat profiles.
- Follow and unfollow other cats.
- Search for cats by name.
- Filter cats by personality.
- Account-specific following functionality.

### 💬 Private Messaging
- Private messaging between accounts.
- Send and receive messages.
- Interactive chat widget.
- Minimise, restore and close the chat widget.
- Emoji picker for messages.
- Message-sending confirmation.

### 🎨 User Interface
- Dark mode and light mode.
- Interactive navigation.
- Status messages and feedback for user actions.
- Interactive buttons, filters and other controls.

### 🛡️ Administrator Functionality
- Dedicated administrator account.
- Administrator role identification.
- Administrative post management.
- Comment management.

---

## 🧰 Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and layout |
| JavaScript | Application functionality |
| localStorage | Browser-side data persistence |
| TypeScript | Automated test development |
| Playwright | End-to-end test automation |
| Node.js / npm | Test execution and dependencies |
| Visual Studio Code | Development environment |

---

# 🧪 Automated Testing – Playwright

The MeowSpace application is accompanied by a Playwright automation suite written in TypeScript.

The tests interact with the application through a Chromium browser, simulating real user behaviour and verifying application functionality.

The suite currently contains **22 test cases**, covering authentication, user roles, posts, comments, photo uploads, profiles, search, filtering, following and private messaging.

## Test Cases

### 1. Browser Data Management

**Test: Delete MeowSpace browser data (local storage)**

- Close the browser context.
- Delete the persistent browser data directory.
- Remove stored browser information to provide a clean starting point.

### 2. Appearance and User Authentication

**Test: Go to the MeowSpace website and switch between dark and light mode**

- Open the application.
- Switch between dark mode and light mode.

**Test: Go to the website and log in as administrator**

- Log in using administrator credentials.
- Enable dark mode if necessary.
- Verify that the administrator role badge is visible.
- Verify that the role attribute is set to `admin`.

**Test: Go to the website and log in as member**

- Log in using regular member credentials.
- Enable dark mode if necessary.
- Verify that the member role badge is visible.
- Verify that the role attribute is set to `user`.

### 3. Posts and Social Interactions

**Test: Go to the website, log in as administrator, and filter posts by type (stories)**

- Log in as administrator.
- Select the Stories filter.
- Verify that the correct filter value is selected.

**Test: Go to the website, log in as the administrator, and like the first 3 posts**

- Log in as administrator.
- Remove existing likes to start with a clean state.
- Like the first three posts.
- Verify that all three posts have the `liked` CSS class.

**Test: Go to the website, log in as administrator, and delete the first post**

- Log in as administrator.
- Delete the first post.
- Accept the confirmation dialog.
- Verify that the deletion confirmation message is displayed.

### 4. Comments and Photo Attachments

**Test: Go to the website, log in as administrator, post a comment, and then delete it**

- Write and publish a comment without a photo.
- Verify that the comment was successfully posted.
- Delete the comment.
- Verify that the deletion confirmation is displayed.

**Test: Go to the website, log in as administrator, post a comment with an attached photo, and then delete it [Select file automatically]**

- Write a comment.
- Automatically select and upload a predefined photo.
- Publish the comment.
- Verify that it was successfully posted.
- Delete the comment.

**Test: Go to the website, log in as administrator, post a comment with an attached photo, and then delete it [Select file manually]**

- Write a comment.
- Open the file-selection dialog.
- Manually select a photo.
- Publish the comment.
- Verify that it was successfully posted.
- Delete the comment.

### 5. Search and Filtering

**Test: Go to the website, log in as administrator, and search by cat name (Simba)**

- Log in as administrator.
- Search for Simba.
- Verify that the displayed cat profile has the correct name.

**Test: Go to the website, log in as administrator, and filter cats by personality (Grumpy)**

- Navigate to the Find a Cat section.
- Select Grumpy as the personality filter.
- Verify that the correct filter value is selected.

### 6. Following Cat Profiles

**Test: Go to the website, log in as the administrator, and follow the first 4 cats on the list**

- Log in as administrator.
- Unfollow any cats already being followed.
- Follow the first four cats.
- Verify that exactly four profiles display the Following status.

### 7. Creating Posts and Uploading Photos

**Test: Go to the website, log in as administrator, create a new post of type "Photo", and then delete it [Select file automatically]**

- Create a new photo post.
- Automatically select and upload a predefined photo.
- Publish the post.
- Verify the publication confirmation.
- Delete the post.

**Test: Go to the website, log in as administrator, create a new post of type "Photo", and then delete it [Select file manually]**

- Create a new photo post.
- Open the file-selection dialog.
- Manually select a photo.
- Publish the post.
- Verify the publication confirmation.
- Delete the post.

### 8. Public and Private Posts

**Test: Go to the website, log in as administrator, create a new post of type "Question", and then delete it [Private Post]**

- Create a Question post.
- Disable the public-post checkbox to make the post private.
- Publish the post.
- Verify the publication confirmation.
- Delete the post.

**Test: Go to the website, log in as administrator, create a new post of type "Question", and then delete it [Public Post]**

- Create a Question post.
- Keep the public-post checkbox enabled.
- Publish the post.
- Verify the publication confirmation.
- Delete the post.

**Test: Go to the website, log in as administrator, create a new post of type "Story", and then delete it**

- Create a Story post.
- Enter the cat's name and post description.
- Publish the post.
- Verify the publication confirmation.
- Delete the post.

### 9. Profile Management

**Test: Go to the website, log in as administrator, edit profile, and restore the profile to its original values**

- Open the Edit Profile dialog.
- Change the cat's name.
- Change the biography.
- Select a different avatar emoji.
- Save the profile.
- Verify that the profile was saved successfully.
- Restore the original profile information.
- Save again and verify the confirmation.

### 10. Chat Widget and Private Messaging

**Test: Go to the website, log in as an administrator, and open the chat widget. Verify that the chat widget can be minimized, restored, and closed.**

- Open the chat widget.
- Verify that it is visible.
- Minimise the widget.
- Verify that the Restore Messages button is available.
- Restore the widget.
- Verify that the Close Messages button is available.
- Close the widget.
- Verify that it is no longer visible.

**Test: Go to the website, log in as administrator, open the chat widget, and send a message to the MeowSpace member Pixel**

- Log in as administrator.
- Open the chat widget.
- Write a message to Pixel.
- Select an emoji.
- Send the message.
- Verify that the private message was sent successfully.

**Test: Go to the website, log in as member, open the chat widget, and reply to the administrator's message**

- Log in as a regular member.
- Open the chat widget.
- Write a reply to the administrator.
- Select an emoji.
- Send the reply.
- Verify that the private message was sent successfully.

---

## 🔍 Testing Approach

The automation suite uses Playwright's browser interaction and assertion capabilities to verify application behaviour.

### Reusable Helper Functions

The test suite includes reusable functions to avoid repeating the same code across multiple tests.

Examples include:

- `login()` – Handles login for both administrator and member accounts.
- `enableDarkmode()` – Enables dark mode when it is not already active.
- `deleteFirstPost()` – Deletes the first post and handles the confirmation dialog.
- `postAndDeleteComment()` – Creates and deletes comments, with optional photo attachments.
- `createPhotoPost()` – Creates photo posts using automatic or manual file selection.
- `createQuestionPost()` – Creates public or private Question posts.
- `openChatWidget()` – Opens the chat widget.
- `sendChatMessage()` – Sends a message with a selected emoji.

### Playwright Techniques Used

- Accessible locators using roles, labels and text.
- Browser navigation and user interaction.
- Form input and dropdown selection.
- File uploads using `setInputFiles()`.
- Manual file selection workflows.
- Handling JavaScript confirmation dialogs.
- Assertions using Playwright's `expect()`.
- Verifying element visibility and text content.
- Checking HTML attributes and CSS classes.
- Counting elements and verifying application states.
- Reusable asynchronous TypeScript functions.
- Persistent Chromium browser contexts.

---

## 🏗️ Project Structure

The application and its automated tests are maintained separately.

```text
MeowSpace/
│
├── index.html
├── styles.css
├── app.js
│
└── playwrightTests/
    └── MeowSpace/
        ├── MeowSpaceCredentials.ts
        ├── meowspace-browser-data/
        ├── cat.png
        ├── cat2.webp
        └── ...
```

The browser data directory is used by Playwright's persistent Chromium context. It is separate from the browser storage used when opening the application manually.

---

## ⚙️ Running the Application

MeowSpace is a frontend-only application.

1. Clone or download the repository.
2. Extract the project files if necessary.
3. Open `index.html` in a browser.

No backend server or database is required for the basic application.

**Note:** Application data is stored in the browser using `localStorage`. Data is associated with the browser and its profile rather than a central online database.

---

## 🧪 Running the Playwright Tests

The automated tests require Node.js and the project dependencies.

Install dependencies:

```bash
npm install
```

Install the Playwright browsers:

```bash
npx playwright install
```

Run the tests:

```bash
npx playwright test
```

Run the tests with a visible browser:

```bash
npx playwright test --headed
```

Open Playwright UI mode:

```bash
npx playwright test --ui
```

**Test setup:** The test suite uses a separate credentials module for administrator and member login details. Add your own local credentials and avoid committing passwords or other sensitive information to a public repository.

**Debugging note:** Several tests currently contain `page.pause()` statements for interactive inspection. These should be removed or disabled when running the suite unattended, particularly in CI environments.

---

## ⚠️ Project Limitations

MeowSpace is a frontend demonstration project rather than a production-ready social networking platform.

- There is no backend server or central database.
- Application data is stored locally in the browser.
- User authentication and permissions are implemented on the frontend and should not be considered secure production authentication.
- Data is not synchronised between different browsers or devices.
- It is intended for development, experimentation and software testing purposes.

---

## 🎯 Project Goals

- Develop a feature-rich frontend web application.
- Practise HTML, CSS and JavaScript development.
- Explore browser-side data persistence using localStorage.
- Create realistic user interactions and application workflows.
- Develop practical end-to-end testing skills using Playwright and TypeScript.
- Demonstrate how automated tests can verify functionality from a user's perspective.

---

**MeowSpace – A little social network for cats, and a playground for software testing. 🐾**

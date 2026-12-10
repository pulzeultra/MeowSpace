import { BrowserContext, chromium, expect, test } from "@playwright/test";
import {
    adminEmailAddress,
    adminPassWord,
    memberEmailAddress,
    memberPassWord,
} from "./MeowSpace/MeowSpaceCredentials";
import * as path from "path";
import fs from "fs";

let context: BrowserContext;
let page;

// Reusable function to log in as either administrator or member, depending on the provided credentials
async function login(emailAddress: string, passWord: string) {
    // Go to the MeowSpace website
    await page.goto(
        `file://${path.resolve("MeowSpace/index.html")}`,
    );

    // Check if the user is already logged in
    const logoutButton = page.getByRole("button", {
        name: "Log out",
    });

    if (await logoutButton.isVisible()) {
        // Log out if already logged in
        await logoutButton.click();
    }

    // Open the login form
    await page
        .getByRole("button", {
            name: "Log in",
        })
        .click();

    // Enter the user's login credentials
    await page
        .getByRole("textbox", {
            name: "Email",
        })
        .fill(emailAddress);

    await page
        .getByRole("textbox", {
            name: "Password",
        })
        .fill(passWord);

    // Submit the login form
    await page
        .getByLabel("Log in to MeowSpace")
        .getByRole("button", {
            name: "Log in",
        })
        .click();
}

//  Reusable function to switch to dark mode if needed
async function enableDarkmode() {
    if (
        await page
            .getByRole("button", {
                name: "Switch to dark mode",
            })
            .isVisible()
    ) {
        // Switch to dark mode
        await page
            .getByRole("button", {
                name: "Switch to dark mode",
            })
            .click();
    }
}

// Reusable function to delete the first post on the page
async function deleteFirstPost() {
    // Accept the JavaScript confirmation popup to delete the post
    page.once("dialog", async (dialog) => {
        await dialog.accept();
    });

    // Click the first Delete button
    await page
        .getByRole("button", {
            name: "Delete post",
        })
        .first()
        .click();
}

// Reusable function to post and delete a comment with optional photo attachment
// Supports three photo-selection methods: no photo, automatic upload, or manual selection
async function postAndDeleteComment(
    photoSelection: "none" | "automatic" | "manual",
) {
    // Add a comment
    await page.locator('input[name="comment"]').first().fill("📦😻");

    // Attach a photo using the selected upload method, if required
    if (photoSelection === "automatic") {
        // Automatically upload a predefined photo
        await page
            .getByLabel("Comments on Mittens's post")
            .locator('input[type="file"]')
            .setInputFiles("./MeowSpace/cat2.webp");
    } else if (photoSelection === "manual") {
        // Open the file-selection dialog to select and upload a photo manually
        await page
            .getByLabel("Comments on Mittens's post")
            .getByText("📷 Add photo")
            .click();
    }

    // Wait until the selected photo is uploaded and the remove-photo button becomes visible
    // This step is skipped when the comment does not include a photo
    if (photoSelection !== "none") {
        await page
            .getByRole("button", {
                name: "Remove selected comment photo",
            })
            .waitFor({
                state: "visible",
            });
    }

    // Post the comment
    await page
        .getByRole("button", {
            name: "Post comment",
        })
        .first()
        .click();

    // Verify that the comment was successfully posted
    await expect(page.getByText("Comment posted! 💬")).toBeVisible();

    // Pause the test for inspection
    await page.pause();

    // Accept the JavaScript confirmation popup
    page.once("dialog", async (dialog) => {
        await dialog.accept();
    });

    // Delete the comment
    await page
        .getByRole("button", {
            name: "Delete comment by Mittens",
        })
        .click();

    // Verify that the comment was successfully deleted
    await expect(
        page.getByText("Comment deleted successfully. 🗑️"),
    ).toBeVisible();
}

// Reusable function to create and publish a post of type 'Photo' using automatic or manual file selection
async function createPhotoPost(selectFileAutomatically: boolean) {
    // Fill in the cat's name
    await page
        .getByRole("textbox", {
            name: "Cat name",
        })
        .fill("Mittens");

    // Select the post type 'Photo'
    await page.getByLabel("Post type").selectOption("photos");

    // Choose how to upload the photo
    if (selectFileAutomatically) {
        // Automatically upload a predefined photo
        await page
            .locator("#photoUploadGroup")
            .getByText("📷 Add photo")
            .setInputFiles("./MeowSpace/cat.png");
    } else {
        // Open the file-selection dialog for manual selection
        await page.locator("#photoUploadGroup").getByText("📷 Add photo").click();
    }

    // Fill in the post description
    await page
        .getByRole("textbox", {
            name: "What's happening?",
        })
        .fill("Give snacks meow!");

    // Wait until the uploaded photo is ready to post
    await page.getByText("Photo ready to post! 📸").waitFor({
        state: "visible",
    });

    // Publish the post
    await page
        .getByRole("button", {
            name: "Publish meow",
        })
        .click();

    // Verify that the post was published successfully
    await expect(page.locator("#postMessage")).toHaveText(
        "Post published successfully! 🐾",
    );
}

// Reusable function to create and publish a post of the type 'Question' publicly or privately
async function createQuestionPost(makePostPrivate: boolean) {
    // Create a post of the type 'Story'
    // Fill in the cat's name
    await page
        .getByRole("textbox", {
            name: "Cat name",
        })
        .fill("Mittens");
    // Click on 'Post Type'
    await page.getByLabel("Post type").click();
    // Select the 'Story' posttype
    await page.getByLabel("Post type").selectOption("Question");
    // Fill in the 'What's happening?' textbox
    await page
        .getByRole("textbox", {
            name: "What's happening?",
        })
        .fill("What's the meowning of life?");

    // Choose if the post should be private or public
    if (makePostPrivate) {
        // Post will be private
        // Uncheck the 'Make this post public' box to make the post public
        await page
            .getByRole("checkbox", {
                name: "Make this post public",
            })
            .click();
        // Click on the 'Post Meow' button
        await page
            .getByRole("button", {
                name: "Publish meow",
            })
            .click();
    } else {
        // Post will be public
        // Click on the 'Post Meow' button
        await page
            .getByRole("button", {
                name: "Publish meow",
            })
            .click();
    }

    // Verify that the post was published successfully
    await expect(page.locator("#postMessage")).toHaveText(
        "Post published successfully! 🐾",
    );

    // Pause the test for inspection
    await page.pause();

    // Delete the first post on the page
    await deleteFirstPost();
}

// Reusable function to open the chat widget
async function openChatWidget() {
    await page
        .getByRole("link", {
            name: "Messages",
        })
        .click();
}

// Reusable function to write a message using the chat widget
async function sendChatMessage(message: string, emoji: string) {
    await page
        .getByRole("textbox", {
            name: "Write a message",
        })
        .fill(message);
    await page
        .getByRole("button", {
            name: "Add emoji",
        })
        .click();
    await page
        .getByRole("button", {
            name: emoji,
        })
        .click();
    await page
        .getByRole("button", {
            name: "Send message",
        })
        .click();
}

test.beforeEach(async () => {
    // Launch Chromium with a persistent browser profile in non-headless mode,
    // maximize the window, and use native window sizing without viewport emulation.
    context = await chromium.launchPersistentContext(
        "./MeowSpace/meowspace-browser-data",
        {
            args: ["--start-maximized"],
            deviceScaleFactor: undefined,
            headless: false,
            viewport: null,
        },
    );

    // Reuse the existing browser tab if available; otherwise, create a new page.
    page = context.pages()[0] ?? (await context.newPage());
});

test("Delete MeowSpace browser data (local storage)", async () => {
    // Close the browser if it is running
    if (context) {
        await context.close();
    }

    // Delete the browser data directory
    fs.rmSync("./MeowSpace/meowspace-browser-data", {
        recursive: true, // Deletes all files and subdirectories inside it.
        force: true, // Prevents an error if the directory doesn't exist.
    });
});

test("Go to the MeowSpace website and switch between dark and light mode", async () => {
    // Go to the MeowSpace website
    await page.goto(
        `file://${path.resolve("MeowSpace/index.html")}`,
    );

    // Switch between dark and light mode, depending on the active mode
    if (
        await page
            .getByRole("button", {
                name: "Switch to dark mode",
            })
            .isVisible()
    ) {
        // Switch to dark mode
        await page
            .getByRole("button", {
                name: "Switch to dark mode",
            })
            .click();
    } else {
        // Switch to light mode
        await page
            .getByRole("button", {
                name: "Switch to light mode",
            })
            .click();
    }

    // Pause the test for inspection
    await page.pause();
});

test("Go to the website and log in as administrator", async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Verify that the logged-in user has the administrator role
    const roleBadge = page.locator("#roleBadge");
    await expect(roleBadge).toBeVisible();
    await expect(roleBadge).toHaveAttribute("data-role", "admin");

    // Pause the test for inspection
    await page.pause();
});

test("Go to the website and log in as member", async () => {
    // Log in as member
    await login(memberEmailAddress, memberPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Verify that the logged-in user has the user role
    const roleBadge = page.locator("#roleBadge");
    await expect(roleBadge).toBeVisible();
    await expect(roleBadge).toHaveAttribute("data-role", "user");

    // Pause the test for inspection
    await page.pause();
});

test("Go to the website, log in as administrator, and filter posts by type (stories)", async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Filter posts by type (stories)
    const filterPosts = page.getByLabel("Filter posts");
    await filterPosts.selectOption("stories");

    // Verify that posts are filtered by type (stories)
    await expect(filterPosts).toHaveValue("stories");

    // Pause the test for inspection
    await page.pause();
});

test("Go to the website, log in as the administrator, and like the first 3 posts", async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Count how many posts are already liked and unlike them if needed
    // This way we always start with a clean slate before we start liking posts
    const likedPosts = page.locator("button.like-btn.liked");
    const likedCount = await likedPosts.count();

    for (let i = 0; i < likedCount; i++) {
        await page.locator("button.like-btn.liked").first().click();
    }

    // Like the first 3 post on the page
    for (let i = 0; i < 3; i++) {
        await page.locator("button.like-btn").nth(i).click();
    }

    // Check if the first 3 posts on the page are liked
    for (let i = 0; i < 3; i++) {
        await expect(page.locator("button.like-btn").nth(i)).toContainClass(
            "liked",
        );
    }

    // Pause the test for inspection
    await page.pause();
});

test("Go to the website, log in as administrator, and delete the first post", async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Delete the first post on the page
    await deleteFirstPost();

    // Verify that the post was successfully deleted
    await expect(page.getByText("Post deleted successfully. 🗑️")).toBeVisible();

    // Pause the test for inspection
    await page.pause();
});

test("Go to the website, log in as administrator, post a comment, and then delete it", async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Post and delete a comment without a photo
    await postAndDeleteComment("none");
});

test("Go to the website, log in as administrator, post a comment with an attached photo, and then delete it [Select file automatically]", async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Post and delete a comment with an automatically selected photo
    await postAndDeleteComment("automatic");
});

test("Go to the website, log in as administrator, post a comment with an attached photo, and then delete it [Select file manually]", async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Post and delete a comment with a manually selected photo
    await postAndDeleteComment("manual");
});

test("Go to the website, log in as administrator, and search by cat name (Simba)", async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Search by cat name (Simba)
    await page
        .getByRole("searchbox", {
            name: "Search cats",
        })
        .fill("Simba");

    // Verify that the search result displays the correct cat profile (Simba)
    await expect(page.locator(".cat-info h3")).toHaveText("Simba");

    // Pause the test for inspection
    await page.pause();
});

test("Go to the website, log in as administrator, and filter cats by personality (Grumpy)", async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Scroll down the the 'Find a cat' section of the website
    await page
        .getByRole("button", {
            name: "Meet the cats",
        })
        .click();

    // Filter cats by personality (Grumpy)
    await page.getByLabel("Filter by personality").selectOption("grumpy");

    // Verify that the filter is set to the correct personality (Grumpy)
    await expect(page.getByLabel("Filter by personality")).toHaveValue("grumpy");

    // Pause the test for inspection
    await page.pause();
});

test("Go to the website, log in as the administrator, and follow the first 4 cats on the list", async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Check how many cats are currently being followed and unfollow them if needed
    // This way we always start with a clean slate before we start following cats
    const followingButtons = page.getByRole("button", {
        name: "Following ✓",
    });

    const followingCount = await followingButtons.count();

    for (let i = 0; i < followingCount; i++) {
        await page
            .getByRole("button", {
                name: "Following ✓",
            })
            .first()
            .click();
    }

    // Follow the first 4 cats on the list
    for (let i = 0; i < 4; i++) {
        await page
            .getByRole("button", {
                name: "Follow",
            })
            .nth(i)
            .click();
    }

    // Check if the first 4 cats on the list are being followed
    await expect(
        page.getByRole("button", {
            name: "Following ✓",
        }),
    ).toHaveCount(4);

    // Pause the test for inspection
    await page.pause();
});

test('Go to the website, log in as administrator, create a new post of type "Photo", and then delete it [Select file automatically]', async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Create a post of the type 'photo' and automatically select the file
    await createPhotoPost(true);

    // Pause the test for inspection
    await page.pause();

    // Delete the first post on the page
    await deleteFirstPost();
});

test('Go to the website, log in as administrator, create a new post of type "Photo", and then delete it [Select file manually]', async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Create a post of the type 'photo'  and manually select the file
    await createPhotoPost(false);

    // Pause the test for inspection
    await page.pause();

    // Delete the first post on the page
    await deleteFirstPost();
});

test('Go to the website, log in as administrator, create a new post of type "Question", and then delete it [Private Post]', async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Create a post of the type 'Question' and post it privately
    await createQuestionPost(true);
});

test('Go to the website, log in as administrator, create a new post of type "Question", and then delete it [Public Post]', async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Create a post of the type 'Question' and post it publicly
    await createQuestionPost(false);
});

test('Go to the website, log in as administrator, create a new post of type "Story", and then delete it', async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Create a post of the type 'Story'
    // Fill in the cat's name
    await page
        .getByRole("textbox", {
            name: "Cat name",
        })
        .fill("Mittens");
    // Click on 'Post Type'
    await page.getByLabel("Post type").click();
    // Select the 'Story' posttype
    await page.getByLabel("Post type").selectOption("Story");
    // Fill in the 'What's happening?' textbox
    await page
        .getByRole("textbox", {
            name: "What's happening?",
        })
        .fill(
            "Mittens is a playful cat who loves to chase laser pointers and nap in sunny spots",
        );
    // Click on the 'Post Meow' button
    await page
        .getByRole("button", {
            name: "Publish meow",
        })
        .click();

    // Verify that the post was published successfully
    await expect(page.locator("#postMessage")).toHaveText(
        "Post published successfully! 🐾",
    );

    // Pause the test for inspection
    await page.pause();

    // Delete the first post on the page
    await deleteFirstPost();
});

test("Go to the website, log in as administrator, edit profile, and restore the profile to its original values", async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Edit the admin profile
    // Click on 'Edit Profile'
    await page
        .getByRole("button", {
            name: "Edit profile",
        })
        .click();
    // Edit cat name
    await page
        .getByRole("dialog", {
            name: "Edit profile",
        })
        .getByLabel("Cat name")
        .fill("Meowly Cyrus");
    // Change bio text
    await page
        .getByRole("textbox", {
            name: "Bio",
        })
        .fill("I came in like a wrecking ball.");
    // Change avatar
    await page.getByLabel("Avatar emoji").selectOption({
        index: 4,
    });
    // Save profile
    await page
        .getByRole("button", {
            name: "Save profile",
        })
        .click();

    // Verify that the profile was edited and saved
    await expect(page.locator("#profileMessage")).toHaveText(
        "Profile saved successfully!",
    );

    // Pause the test for inspection
    await page.pause();

    // restore the profile to its original values
    // Click on 'Edit Profile'
    await page
        .getByRole("button", {
            name: "Edit profile",
        })
        .click();
    // Edit cat name
    await page
        .getByRole("dialog", {
            name: "Edit profile",
        })
        .getByLabel("Cat name")
        .fill("Mittens");
    // Change bio text
    await page
        .getByRole("textbox", {
            name: "Bio",
        })
        .fill("Professional napper. Amateur keyboard thief.");
    // Change avatar
    await page.getByLabel("Avatar emoji").selectOption({
        index: 0,
    });
    // Save profile
    await page
        .getByRole("button", {
            name: "Save profile",
        })
        .click();

    // Verify that the profile was edited and saved
    await expect(page.locator("#profileMessage")).toHaveText(
        "Profile saved successfully!",
    );
});

test("Go to the website, log in as an administrator, and open the chat widget. Verify that the chat widget can be minimized, restored, and closed.", async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Open the chat widget
    await openChatWidget();

    // Verify that the chat widget is visible
    await expect(
        page.getByRole("button", {
            name: "Minimize messages",
        }),
    ).toBeVisible();

    // Pause the test for inspection
    await page.pause();

    // Minimize the chat widget
    await page
        .getByRole("button", {
            name: "Minimize messages",
        })
        .click();

    // Verify that the chat widget is visable and can be restored
    await expect(
        page.getByRole("button", {
            name: "Restore messages",
        }),
    ).toBeVisible();

    // Pause the test for inspection
    await page.pause();

    // Restore the chat widget
    await page
        .getByRole("button", {
            name: "Restore messages",
        })
        .click();

    // Verify that the chat widget is restored and can be closed
    await expect(
        page.getByRole("button", {
            name: "Close messages",
        }),
    ).toBeVisible();

    // Pause the test for inspection
    await page.pause();

    // Close the chat widget
    await page
        .getByRole("button", {
            name: "Close messages",
        })
        .click();

    // Verify that the chat widget is closed on not visable anymore
    await expect(
        page.getByRole("button", {
            name: "Close messages",
        }),
    ).toBeHidden();

    // Pause the test for inspection
    await page.pause();
});

test("Go to the website, log in as administrator, open the chat widget, and send a message to the MeowSpace member Pixel", async () => {
    // Log in as administrator
    await login(adminEmailAddress, adminPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Open the chat widget
    await openChatWidget();

    // Send a message to the MeowSpace member Pixel
    await sendChatMessage("You are banned!", "Angry face");

    // Verify that the private message was sent
    await expect(page.getByText("Message sent! 💌")).toBeVisible();

    // Pause the test for inspection
    await page.pause();
});

test("Go to the website, log in as member, open the chat widget, and reply to the administrator's message", async () => {
    // Log in as administrator
    await login(memberEmailAddress, memberPassWord);

    // Enable dark mode if it's inactive
    await enableDarkmode();

    // Open the chat widget
    await openChatWidget();

    // Relpy to the administrator's message
    await sendChatMessage("NOOOOOOO!", "Loudly crying face");

    // Verify that the private message was sent
    await expect(page.getByText("Message sent! 💌")).toBeVisible();

    // Pause the test for inspection
    await page.pause();
});

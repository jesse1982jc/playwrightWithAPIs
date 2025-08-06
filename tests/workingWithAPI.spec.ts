import { test, expect, request } from "@playwright/test";
import tags from "../test-data/tags.json";

test.beforeEach(async ({ page }) => {
  // 攔截第一個API，改tag資料
  // 模擬API(Mock API)，要在進入該網頁之前做
  await page.route("*/**/api/tags", async (route) => {
    // json 資料可以寫在外面，另一個資料夾裡面的 JSON 檔案

    // 攔截API，並給它假資料，要用 fulfill
    await route.fulfill({
      body: JSON.stringify(tags),
    });
  });

  await page.goto("https://conduit.bondaracademy.com/");
  // 在上面載入網頁後，加上一些延遲，讓 tags 顯示出來
  await page.waitForTimeout(500);
});

test("fisrt test", async ({ page }) => {
  // 攔截API，改文章的標題、描述
  await page.route("*/**/api/articles*", async (route) => {
    const response = await route.fetch();
    const responseBody = await response.json();
    // 改資料
    responseBody.articles[0].title = "This is a Mock test title.";
    responseBody.articles[0].description = "This is a Mock test description.";
    // 改好送出資料
    await route.fulfill({
      body: JSON.stringify(responseBody),
    });
  });

  // 重新整理頁面
  await page.getByText(" Global Feed ").click();

  await expect(page.locator(".navbar-brand")).toHaveText("conduit");

  // 上面 beforeEach 的第一個斷言
  await expect(page.locator(".tag-list .tag-pill")).toHaveCount(2);

  // 上面 beforeEach 的第二個斷言
  await expect(page.locator("app-article-list h1").first()).toHaveText(
    "This is a Mock test title."
  );
  await expect(page.locator("app-article-list p").first()).toHaveText(
    "This is a Mock test description."
  );

  // 如果沒有上面兩條斷言，就要加上讓它逾時的指令
  // await page.waitForTimeout(1000);
});

// 用 API 新增文章，用 playwright UI 刪除文章
test("delete article", async ({ page, request }) => {
  // // 先用 login API 找出 token
  // const response = await request.post(
  //   "https://conduit-api.bondaracademy.com/api/users/login",
  //   {
  //     data: { user: { email: "jcjchuhu2@gmail.com", password: "abcd1234" } },
  //   }
  // );

  // const responseBody = await response.json();
  // // console.log(responseBody.user.token);
  // const accessToken = responseBody.user.token;

  // 再用 article API 新增文章內容
  const articleResponse = await request.post(
    "https://conduit-api.bondaracademy.com/api/articles/",
    {
      data: {
        article: {
          title: "It is a title",
          description: "It is a description",
          body: "It is a body",
          tagList: [],
        },
      },
      // headers: {
      //   Authorization: `Token ${accessToken}`,
      // },
    }
  );

  // 斷言
  expect(articleResponse.status()).toEqual(201);

  // 重新整理
  await page.getByText(" Global Feed ").click();
  // 找到之前用API創建的文章
  await page.getByText("It is a title").click();
  // 刪除文章
  await page.getByRole("button", { name: "Delete Article" }).first().click();
  // 再重新整理一次
  await page.getByText(" Global Feed ").click();
  // 斷言
  await expect(page.locator("app-article-list h1").first()).not.toContainText(
    "It is a title"
  );
});

// 用 playwright UI 新增文章，用 API 刪除文章
test("create article", async ({ page, request }) => {
  // 手動新建文章
  await page.getByText(" New Article ").click();
  await page.getByPlaceholder("Article Title").fill("what's playwright?");
  await page
    .getByPlaceholder("What's this article about?")
    .fill("playwright description");
  await page
    .getByPlaceholder("Write your article (in markdown)")
    .fill("playwright is so fun!");
  await page.getByRole("button", { name: " Publish Article " }).click();

  // 從上面按「新增文章」，攔截API的 slug ID
  const articleResponse = await page.waitForResponse(
    "https://conduit-api.bondaracademy.com/api/articles/"
  );
  // response 回應記得要轉成 json 格式
  const articleResponseBody = await articleResponse.json();
  const slugId = articleResponseBody.article.slug;

  // 斷言
  await expect(page.locator("app-article-page h1")).toHaveText(
    "what's playwright?"
  );

  // 返回首頁 global feed
  await page.getByText(" Home ").click();
  await page.getByText(" Global Feed ").click();
  // 斷言
  await expect(page.locator("app-article-list h1").first()).toHaveText(
    "what's playwright?"
  );

  // 用 API 執行 刪除文章
  // 先用 login API 找出 token
  // const response = await request.post(
  //   "https://conduit-api.bondaracademy.com/api/users/login",
  //   {
  //     data: { user: { email: "jcjchuhu2@gmail.com", password: "abcd1234" } },
  //   }
  // );
  // const responseBody = await response.json();
  // const accessToken = responseBody.user.token;

  const deleteArticleResponse = await request.delete(
    `https://conduit-api.bondaracademy.com/api/articles/${slugId}`,
    {
      // headers: {
      //   authorization: `Token ${accessToken}`,
      // },
    }
  );

  // 斷言
  expect(deleteArticleResponse.status()).toEqual(204);
});

import { test as setup } from "@playwright/test";
import user from "../.auth/user.json";
import fs from "fs";

// 創建儲存使用者資訊的檔案
const authFile = ".auth/user.json";

setup("authentication", async ({ request }) => {
  // await page.goto("https://conduit.bondaracademy.com/");
  // // 在上面載入網頁後，加上一些延遲，讓 tags 顯示出來
  // // await page.waitForTimeout(500);

  // // 登入動作
  // await page.getByText(" Sign in ").click();
  // await page.getByPlaceholder("Email").fill("jcjchuhu2@gmail.com");
  // await page.getByPlaceholder("password").fill("abcd1234");
  // await page.getByRole("button", { name: " Sign in " }).click();
  // await page.waitForResponse("https://conduit-api.bondaracademy.com/api/tags");

  // await page.context().storageState({ path: authFile });

  // 先用 login API 找出 token
  const response = await request.post(
    "https://conduit-api.bondaracademy.com/api/users/login",
    {
      data: { user: { email: "jcjchuhu2@gmail.com", password: "abcd1234" } },
    }
  );

  const responseBody = await response.json();
  // console.log(responseBody.user.token);
  const accessToken = responseBody.user.token;
  // 更新 user.json檔案裡的 token
  user.origins[0].localStorage[0].value = accessToken;
  // 使用 fs 內建的函式
  fs.writeFileSync(authFile, JSON.stringify(user));

  process.env["ACCESS_TOKEN"] = accessToken;
});

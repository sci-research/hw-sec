import {defineConfig,devices} from "@playwright/test";
export default defineConfig({
  testDir:"./tests/e2e",
  forbidOnly:!!process.env.CI,
  retries:0,
  workers:1,
  reporter:[["list"],["html",{open:"never"}]],
  use:{baseURL:"http://127.0.0.1:8080/hw-sec/",trace:"retain-on-failure"},
  projects:[{name:"chromium",use:{...devices["Desktop Chrome"]}}],
  webServer:{command:"npm run preview",url:"http://127.0.0.1:8080/hw-sec/",reuseExistingServer:false,timeout:30000}
});

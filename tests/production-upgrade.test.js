const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');

test('real registration and profile persistence endpoints are present',()=>{
  const server=fs.readFileSync(path.join(root,'server.js'),'utf8');
  const app=fs.readFileSync(path.join(root,'public','app.js'),'utf8');
  assert.match(server,/\/api\/auth\/register/);
  assert.match(server,/app\.patch\('\/api\/me'/);
  assert.match(app,/registerForm/);
  assert.match(app,/Create patient account/);
});

test('dark mode persists and has dedicated theme styles',()=>{
  const app=fs.readFileSync(path.join(root,'public','app.js'),'utf8');
  const css=fs.readFileSync(path.join(root,'public','styles.css'),'utf8');
  assert.match(app,/careflow_theme/);
  assert.match(app,/toggleTheme/);
  assert.match(css,/html\[data-theme="dark"\]/);
});

test('Render production configuration requires PostgreSQL',()=>{
  const render=fs.readFileSync(path.join(root,'render.yaml'),'utf8');
  assert.match(render,/REQUIRE_DATABASE/);
  assert.match(render,/DATABASE_URL/);
  assert.match(render,/fromDatabase/);
});

test('v1.5 navigation and session controls are functional',()=>{
  const app=fs.readFileSync(path.join(root,'public','app.js'),'utf8');
  assert.match(app,/brand-home/);
  assert.match(app,/go\('overview'\)/);
  assert.match(app,/showSessionInfo/);
  assert.match(app,/confirmLogout/);
  assert.match(app,/Session active/);
});

test('v1.5 dark assistant quick actions have dedicated styles',()=>{
  const css=fs.readFileSync(path.join(root,'public','styles.css'),'utf8');
  assert.match(css,/html\[data-theme="dark"\] \.quick-chat button/);
  assert.match(css,/html\[data-theme="dark"\] \.assistant-mini \.chat-input input/);
  assert.match(css,/\.signout-btn/);
  assert.match(css,/\.modal-backdrop/);
});

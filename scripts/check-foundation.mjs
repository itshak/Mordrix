import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const required = ['AGENTS.md','README.md','docs/engineering/CI-BENCHMARKS.md','docs/strategy/PRODUCT-STRATEGY.md','openspec/config.yaml'];
for (const path of required) assert.ok(existsSync(path), 'Missing ' + path);
for (const path of ['LICENSE','LICENSE.md','LICENSE.txt','COPYING','COPYING.md']) assert.ok(!existsSync(path), 'Project license requires explicit owner decision: ' + path);
assert.match(readFileSync('README.md','utf8'), /No project license is provided/i);
assert.match(readFileSync('AGENTS.md','utf8'), /GitHub-hosted Actions is the mandatory/);
console.log('Foundation policy checks passed');

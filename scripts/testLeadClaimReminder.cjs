const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm"),
  ts = require("typescript");
const mod = { exports: {} };
const code = ts.transpileModule(
  fs.readFileSync("utils/leadClaimReminderNotification.ts", "utf8"),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
    reportDiagnostics: true,
  },
);
assert.equal(code.diagnostics.length, 0);
vm.runInNewContext("(function(module,exports){" + code.outputText + "})", {})(
  mod,
  mod.exports,
);
const api = mod.exports,
  user = "66221dc54466e501b1aac626";
let changes = 0;
const unsubscribe = api.subscribeLeadClaimReminder(() => changes++);
assert.equal(
  api.queueLeadClaimReminder({
    type: "Meeting",
    recipientId: user,
    reminderId: "one",
  }),
  false,
);
assert.equal(
  api.queueLeadClaimReminder({
    type: "LeadClaimReminder",
    recipientId: "invalid",
    reminderId: "one",
  }),
  false,
);
assert.equal(
  api.queueLeadClaimReminder({
    type: "LeadClaimReminder",
    recipientId: user,
    reminderId: "one",
  }),
  true,
);
const reminder = api.pendingLeadClaimReminder();
assert.ok(reminder);
assert.equal(changes, 2);
api.queueLeadClaimReminder({
  type: "LeadClaimReminder",
  recipientId: user,
  reminderId: "one",
});
assert.equal(changes, 2);
assert.equal(api.leadClaimReminderDestination(reminder, "someone-else"), null);
const destination = api.leadClaimReminderDestination(reminder, user);
assert.equal(destination.screen, "allLead2");
assert.equal(destination.params.screen, "allLead");
assert.equal(destination.params.params.tabType, "lead");
assert.equal(destination.params.params.filterMyLeads, true);
api.consumeLeadClaimReminder("one");
assert.equal(api.pendingLeadClaimReminder(), null);
api.queueLeadClaimReminder({
  type: "LeadClaimReminder",
  recipientId: user,
  reminderId: "one",
});
assert.equal(api.pendingLeadClaimReminder(), null);
unsubscribe();
// The app root handles live and cold-start responses.
{
  const source = fs.readFileSync("App.tsx", "utf8");
  assert.equal(
    (source.match(/if \(queueLeadClaimReminder\(notData\)\)/g) || []).length,
    2,
  );
  assert.equal(
    (source.match(/if \(queueMeetingNotification\(notData\)\)/g) || []).length,
    2,
  );
}
const source = fs.readFileSync("navigation/StackNavigation.tsx", "utf8");
assert.match(source, /!claimReminder \|\| !user\?\._id \|\| !permissionsReady/);
assert.match(source, /navigate\("Dashboard", destination\)/);
console.log(
  "PASS: reminder queue, cold-start replay deduplication, recipient isolation, own Leads listing target and existing meeting handler wiring.",
);

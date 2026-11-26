import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import ts from 'typescript'

const loadTsModule = async (relativePath) => {
  const source = await readFile(new URL(relativePath, import.meta.url), 'utf8')
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText
  return import(`data:text/javascript;base64,${Buffer.from(output).toString('base64')}`)
}

const {
  BAN_REASON_MAX_LENGTH,
  BAN_REASON_MIN_LENGTH,
  applyUserBanOverlay,
  extractServerErrorMessage,
  getAvatarInitial,
  getUserBanRestriction,
  mapUserRecord,
  mapUsersResponse,
  validateBanReason,
} = await loadTsModule('../src/features/admin/model.ts')

const {
  REPLICATION_CHECKS,
  mapAlertsToReplicationChecks,
  summarizeReplicationChecks,
} = await loadTsModule('../src/features/admin/dataProtection.ts')

test('maps GET /users response with optional ban and role fields', () => {
  const page = mapUsersResponse({
    data: [
      {
        id: 'u-1',
        email: 'alice@example.com',
        fullName: 'Alice Example',
        username: 'alice',
        picture: null,
        createdAt: '2026-11-20T16:22:01.159Z',
        status: 'ACTIVE',
      },
      {
        id: 'u-2',
        email: 'bob@example.com',
        fullName: 'Bob Banned',
        username: null,
        picture: 'https://cdn.example/avatar.png',
        createdAt: '2026-11-19T10:00:00.000Z',
        status: 'BANNED',
        bannedAt: '2026-11-26T12:00:00.000Z',
        banReason: 'Abuse report',
        bannedBy: 'admin-1',
        roles: ['USER'],
      },
    ],
    meta: { total: 42, page: 1, limit: 20, lastPage: 3 },
  })

  assert.equal(page.meta.total, 42)
  assert.equal(page.meta.lastPage, 3)
  assert.equal(page.data[0].bannedAt, null)
  assert.equal(page.data[0].banReason, null)
  assert.equal(page.data[0].roles, null)
  assert.equal(page.data[1].status, 'BANNED')
  assert.equal(page.data[1].banReason, 'Abuse report')
  assert.equal(page.data[1].bannedBy, 'admin-1')
  assert.deepEqual(page.data[1].roles, ['USER'])
})

test('rejects malformed user payloads', () => {
  assert.throws(() => mapUsersResponse(null), /Malformed users list response/)
  assert.throws(() => mapUsersResponse({ data: 'bad' }), /missing data array/)
  assert.throws(() => mapUserRecord({ email: 'missing-id@example.com' }), /missing an id/)
})

test('applyUserBanOverlay preserves server fields when present and fills missing session fields', () => {
  const active = mapUserRecord({
    id: 'u-1',
    email: 'a@example.com',
    fullName: 'Test User',
    username: 'test_user',
    picture: null,
    createdAt: '2026-11-20T00:00:00.000Z',
    status: 'ACTIVE',
  })

  const bannedSession = applyUserBanOverlay(active, {
    status: 'BANNED',
    banReason: 'Demo reason',
    bannedAt: '2026-11-26T14:00:00.000Z',
    bannedBy: 'admin-1',
  })
  assert.equal(bannedSession.status, 'BANNED')
  assert.equal(bannedSession.banReason, 'Demo reason')
  assert.equal(bannedSession.bannedAt, '2026-11-26T14:00:00.000Z')

  const serverProvided = mapUserRecord({
    ...active,
    status: 'BANNED',
    banReason: 'Server reason',
    bannedAt: '2026-11-26T13:00:00.000Z',
  })
  const merged = applyUserBanOverlay(serverProvided, {
    status: 'BANNED',
    banReason: 'Local fallback',
    bannedAt: '2026-11-26T14:00:00.000Z',
    bannedBy: 'admin-1',
  })
  assert.equal(merged.banReason, 'Server reason')
  assert.equal(merged.bannedAt, '2026-11-26T13:00:00.000Z')

  const unbanned = applyUserBanOverlay(merged, {
    status: 'ACTIVE',
    banReason: null,
    bannedAt: null,
    bannedBy: null,
  })
  assert.equal(unbanned.status, 'ACTIVE')
  assert.equal(unbanned.banReason, null)
  assert.equal(unbanned.bannedAt, null)
})

test('validates ban reasons with trim, minimum, and maximum bounds', () => {
  assert.equal(validateBanReason('   ').valid, false)
  assert.match(validateBanReason('').error, /Enter a ban reason/)

  const tooShort = 'x'.repeat(BAN_REASON_MIN_LENGTH - 1)
  assert.equal(validateBanReason(tooShort).valid, false)

  const exactMin = 'x'.repeat(BAN_REASON_MIN_LENGTH)
  assert.deepEqual(validateBanReason(`  ${exactMin}  `), {
    valid: true,
    reason: exactMin,
    error: null,
  })

  const exactMax = 'x'.repeat(BAN_REASON_MAX_LENGTH)
  assert.equal(validateBanReason(exactMax).valid, true)

  const tooLong = 'x'.repeat(BAN_REASON_MAX_LENGTH + 1)
  assert.equal(validateBanReason(tooLong).valid, false)
})

test('disables ban for self and exposed ADMIN accounts', () => {
  assert.deepEqual(
    getUserBanRestriction({ id: 'admin-1', roles: null }, { id: 'admin-1' }),
    { disabled: true, reason: 'You cannot ban your own account.' },
  )
  assert.deepEqual(
    getUserBanRestriction({ id: 'admin-2', roles: ['USER', 'ADMIN'] }, { id: 'admin-1' }),
    { disabled: true, reason: 'Administrator accounts cannot be banned.' },
  )
  assert.deepEqual(
    getUserBanRestriction({ id: 'user-8', roles: ['USER'] }, { id: 'admin-1' }),
    { disabled: false, reason: null },
  )
  assert.deepEqual(
    getUserBanRestriction({ id: 'user-8', roles: null }, { id: 'admin-1' }),
    { disabled: false, reason: null },
  )
})

test('derives avatar initial and parses server errors cleanly', () => {
  assert.equal(getAvatarInitial({ fullName: '  alice', username: 'a', email: 'a@b.com' }), 'A')
  assert.equal(getAvatarInitial({ fullName: '', username: 'vstress_008', email: 'a@b.com' }), 'V')
  assert.equal(getAvatarInitial({ fullName: '', username: null, email: 'user@b.com' }), 'U')
  assert.equal(getAvatarInitial({ fullName: '', username: null, email: '' }), '?')

  assert.equal(
    extractServerErrorMessage(JSON.stringify({ statusCode: 409, message: 'You cannot ban yourself' }), 409, 'Failed'),
    'You cannot ban yourself',
  )
  assert.equal(
    extractServerErrorMessage(
      JSON.stringify({ message: 'Validation failed', errors: [{ message: 'reason too short' }] }),
      400,
      'Failed',
    ),
    'reason too short',
  )
  assert.equal(
    extractServerErrorMessage('<html>502 Bad Gateway</html>', 502, 'Unable to ban user'),
    'Unable to ban user (502)',
  )
})

test('maps all 8 replication checks to OK when quiet and FIRING when alert is active', () => {
  assert.equal(REPLICATION_CHECKS.length, 8)
  const expectedNames = [
    'VeloraQdrantNodeUnreachable',
    'VeloraQdrantReplicaNotActive',
    'VeloraQdrantClusterPeerMissing',
    'VeloraIndexingStandbyNotStreaming',
    'VeloraIndexingStandbyReplayLag',
    'VeloraIndexingSlotWalRetention',
    'VeloraReplicationProbeFailing',
    'VeloraReplicationProbeStale',
  ]
  assert.deepEqual(
    REPLICATION_CHECKS.map((item) => item.alertName),
    expectedNames,
  )

  const quiet = mapAlertsToReplicationChecks([
    {
      name: 'VeloraReelPipelineStalled',
      state: 'firing',
      severity: 'warning',
      service: 'content-service',
      host: null,
      activeAt: '2026-11-26T10:00:00Z',
      value: 1,
      summary: 'Unrelated alert',
      description: 'Should not affect data protection checks.',
      labels: {},
      annotations: {},
    },
    {
      name: 'VeloraQdrantNodeUnreachable',
      state: 'pending',
      severity: 'warning',
      service: 'qdrant',
      host: null,
      activeAt: '2026-11-26T10:00:00Z',
      value: 1,
      summary: 'Pending should stay OK until firing',
      description: '',
      labels: {},
      annotations: {},
    },
  ])

  assert.deepEqual(summarizeReplicationChecks(quiet), {
    total: 8,
    okCount: 8,
    firingCount: 0,
  })
  assert.ok(quiet.every((check) => check.status === 'OK' && check.firingAlerts.length === 0))

  const degraded = mapAlertsToReplicationChecks([
    {
      name: 'VeloraIndexingStandbyReplayLag',
      state: 'firing',
      severity: 'warning',
      service: 'postgres-replica',
      host: 'velora-node-2',
      activeAt: '2026-11-26T12:00:00Z',
      value: 45,
      summary: 'Standby replay lag exceeds threshold',
      description: 'Replay lag is 45 seconds.',
      labels: { slot: 'node2_standby' },
      annotations: { action: 'Check network link to velora-node-2.' },
    },
    {
      name: 'VeloraQdrantClusterPeerMissing',
      state: 'firing',
      severity: 'critical',
      service: 'qdrant',
      host: 'velora-node-2',
      activeAt: '2026-11-26T12:05:00Z',
      value: 2,
      summary: 'Peer missing from Qdrant cluster',
      description: 'Peer 2 is absent from cluster consensus.',
      labels: {},
      annotations: {},
    },
  ])

  assert.deepEqual(summarizeReplicationChecks(degraded), {
    total: 8,
    okCount: 6,
    firingCount: 2,
  })
  const lagCheck = degraded.find(
    (item) => item.definition.alertName === 'VeloraIndexingStandbyReplayLag',
  )
  assert.equal(lagCheck.status, 'FIRING')
  assert.equal(lagCheck.firingAlerts[0].summary, 'Standby replay lag exceeds threshold')
  assert.equal(lagCheck.firingAlerts[0].host, 'velora-node-2')
})

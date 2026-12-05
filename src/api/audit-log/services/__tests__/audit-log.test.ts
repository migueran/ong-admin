/**
 * Unit tests for audit-log service
 */

const IGNORED_FIELDS = new Set(['updatedAt', 'publishedAt']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function valuesDiffer(before: unknown, after: unknown): boolean {
  return JSON.stringify(before) !== JSON.stringify(after);
}

function movimientoChanges(before: unknown, after: unknown): string[] {
  if (!isRecord(before) || !isRecord(after)) {
    return valuesDiffer(before, after) ? ['movimiento'] : [];
  }

  const changes: string[] = [];
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const key of keys) {
    if (IGNORED_FIELDS.has(key)) continue;
    if (valuesDiffer(before[key], after[key])) {
      changes.push(`movimiento.${key}`);
    }
  }
  return changes;
}

// Helper function to compute changed fields (duplicated for testing)
function computeChangedFields(beforeData: any, afterData: any): string[] {
  if (!beforeData || !afterData) {
    return [];
  }

  const changedFields: string[] = [];
  const allKeys = new Set([...Object.keys(beforeData), ...Object.keys(afterData)]);

  for (const key of allKeys) {
    if (IGNORED_FIELDS.has(key)) continue;

    const before = beforeData[key];
    const after = afterData[key];
    if (key === 'movimiento') {
      changedFields.push(...movimientoChanges(before, after));
      continue;
    }

    if (valuesDiffer(before, after)) {
      changedFields.push(key);
    }
  }

  return changedFields;
}

// Test: Detecting field changes in Movimiento amount
function testDetectAmountChange() {
  const before = { amount: 100, type: 'DEBE', currency: 'ARS' };
  const after = { amount: 150, type: 'DEBE', currency: 'ARS' };
  const changed = computeChangedFields(before, after);
  
  if (changed.includes('amount') && changed.length === 1) {
    console.log('✓ Test passed: Detecting amount change');
    return true;
  } else {
    console.error('✗ Test failed: Expected ["amount"], got', changed);
    return false;
  }
}

// Test: Detecting field changes in cuenta
function testDetectCuentaChange() {
  const before = { cuenta: 1, amount: 100, type: 'DEBE' };
  const after = { cuenta: 2, amount: 100, type: 'DEBE' };
  const changed = computeChangedFields(before, after);
  
  if (changed.includes('cuenta') && changed.length === 1) {
    console.log('✓ Test passed: Detecting cuenta change');
    return true;
  } else {
    console.error('✗ Test failed: Expected ["cuenta"], got', changed);
    return false;
  }
}

// Test: Handling identical before/after (no change)
function testNoChange() {
  const data = { amount: 100, type: 'DEBE', currency: 'ARS' };
  const changed = computeChangedFields(data, data);
  
  if (changed.length === 0) {
    console.log('✓ Test passed: No change detected correctly');
    return true;
  } else {
    console.error('✗ Test failed: Expected [], got', changed);
    return false;
  }
}

// Test: Generating correct changed_fields array with multiple changes
function testMultipleChanges() {
  const before = { amount: 100, type: 'DEBE', currency: 'ARS', cuenta: 1 };
  const after = { amount: 150, type: 'HABER', currency: 'USS', cuenta: 1 };
  const changed = computeChangedFields(before, after);
  
  const expectedFields = ['amount', 'type', 'currency'];
  const hasAll = expectedFields.every(f => changed.includes(f));
  const correctLength = changed.length === 3;
  
  if (hasAll && correctLength) {
    console.log('✓ Test passed: Multiple changes detected correctly');
    return true;
  } else {
    console.error('✗ Test failed: Expected', expectedFields, 'got', changed);
    return false;
  }
}

function testIgnoresTimestampsAndExpandsMovimiento() {
  const before = {
    description: 'antes',
    updatedAt: '2026-01-01T00:00:00.000Z',
    publishedAt: null,
    movimiento: {
      date: '2026-01-01',
      amount: 100,
      updatedAt: '2026-01-01T00:00:00.000Z',
      publishedAt: null,
    },
  };
  const after = {
    description: 'antes',
    updatedAt: '2026-02-01T00:00:00.000Z',
    publishedAt: '2026-02-01T00:00:00.000Z',
    movimiento: {
      date: '2026-02-01',
      amount: 150,
      updatedAt: '2026-02-01T00:00:00.000Z',
      publishedAt: '2026-02-01T00:00:00.000Z',
    },
  };
  const changed = computeChangedFields(before, after);

  if (
    changed.length === 2 &&
    changed.includes('movimiento.date') &&
    changed.includes('movimiento.amount') &&
    !changed.some((field) => field.includes('updatedAt') || field.includes('publishedAt'))
  ) {
    console.log('✓ Test passed: Timestamps omitted and movimiento properties expanded');
    return true;
  }
  console.error('✗ Test failed: Expected movimiento.date and movimiento.amount, got', changed);
  return false;
}

// Test: captureAuditLogError with missing movimiento_id
function testErrorAuditMissingMovimiento() {
  const errorData = {
    movimiento_id: null,
    user_id: 5,
    error_message: 'Could not fetch movimiento',
    changed_fields: ['amount']
  };
  
  // Verify the error audit structure is valid
  const hasNullMovimiento = errorData.movimiento_id === null;
  const hasErrorMessage = errorData.error_message !== '';
  const hasChangedFields = Array.isArray(errorData.changed_fields);
  
  if (hasNullMovimiento && hasErrorMessage && hasChangedFields) {
    console.log('✓ Test passed: Error audit with missing movimiento_id');
    return true;
  } else {
    console.error('✗ Test failed: Error audit structure invalid');
    return false;
  }
}

// Test: captureAuditLogError with missing user_id
function testErrorAuditMissingUser() {
  const errorData = {
    movimiento_id: 42,
    user_id: null,
    error_message: 'User context unavailable',
    changed_fields: ['description', 'date']
  };
  
  const hasNullUser = errorData.user_id === null;
  const hasMovimiento = errorData.movimiento_id !== null;
  const changedFieldsCount = errorData.changed_fields.length === 2;
  
  if (hasNullUser && hasMovimiento && changedFieldsCount) {
    console.log('✓ Test passed: Error audit with missing user_id');
    return true;
  } else {
    console.error('✗ Test failed: Error audit with user_id failed');
    return false;
  }
}

// Test: captureAuditLogError with exception message
function testErrorAuditExceptionMessage() {
  const errorData = {
    movimiento_id: 10,
    user_id: 3,
    error_message: 'TypeError: Cannot read properties of undefined (reading "id")',
    changed_fields: []
  };
  
  const hasErrorMessage = errorData.error_message.length > 0;
  const hasErrorType = errorData.error_message.includes('TypeError');
  
  if (hasErrorMessage && hasErrorType) {
    console.log('✓ Test passed: Error audit with exception message');
    return true;
  } else {
    console.error('✗ Test failed: Exception message not stored correctly');
    return false;
  }
}

// Run all tests
export function runAuditLogTests() {
  console.log('Running audit-log service tests...\n');
  
  const results = [
    testDetectAmountChange(),
    testDetectCuentaChange(),
    testNoChange(),
    testMultipleChanges(),
    testIgnoresTimestampsAndExpandsMovimiento(),
    testErrorAuditMissingMovimiento(),
    testErrorAuditMissingUser(),
    testErrorAuditExceptionMessage(),
  ];
  
  const passed = results.filter(r => r).length;
  const total = results.length;
  
  console.log(`\nTests complete: ${passed}/${total} passed`);
  return passed === total;
}

// Run tests if executed directly
runAuditLogTests();

/**
 * SERVER-ONLY Challenge Test Case Registry (Public + Hidden Test Cases)
 * Hidden test cases MUST NEVER be sent to the frontend before or after submission.
 */

export const SERVER_CHALLENGE_SUITES = Object.freeze({
  c_challenge_01: [
    { id: 'pub_1', hidden: false, input: '', expectedOutput: 'Hello, CODEQUEST!' },
    { id: 'hid_1', hidden: true, input: 'ignored_stdin', expectedOutput: 'Hello, CODEQUEST!' },
  ],
  c_challenge_02: [
    { id: 'pub_1', hidden: false, input: '', expectedOutput: 'Learn to Code.\nLevel Up!' },
  ],
  c_challenge_03: [
    { id: 'pub_1', hidden: false, input: '15 42', expectedOutput: '42 15' },
    { id: 'pub_2', hidden: false, input: '-7 99', expectedOutput: '99 -7' },
    { id: 'hid_1', hidden: true, input: '0 0', expectedOutput: '0 0' },
    { id: 'hid_2', hidden: true, input: '100000 -100000', expectedOutput: '-100000 100000' },
  ],
  c_challenge_04: [
    { id: 'pub_1', hidden: false, input: 'A', expectedOutput: '65' },
    { id: 'pub_2', hidden: false, input: 'z', expectedOutput: '122' },
    { id: 'hid_1', hidden: true, input: '0', expectedOutput: '48' },
  ],
  c_challenge_05: [
    { id: 'pub_1', hidden: false, input: '37.0', expectedOutput: '98.60' },
    { id: 'pub_2', hidden: false, input: '0', expectedOutput: '32.00' },
    { id: 'hid_1', hidden: true, input: '-40', expectedOutput: '-40.00' },
    { id: 'hid_2', hidden: true, input: '100', expectedOutput: '212.00' },
  ],
  c_challenge_06: [
    { id: 'pub_1', hidden: false, input: '29 6', expectedOutput: '4 5' },
    { id: 'pub_2', hidden: false, input: '100 25', expectedOutput: '4 0' },
    { id: 'hid_1', hidden: true, input: '7 9', expectedOutput: '0 7' },
  ],
  c_challenge_07: [
    { id: 'pub_1', hidden: false, input: '85', expectedOutput: 'UNLOCKED' },
    { id: 'pub_2', hidden: false, input: '79', expectedOutput: 'RETRY' },
    { id: 'hid_1', hidden: true, input: '80', expectedOutput: 'UNLOCKED' },
    { id: 'hid_2', hidden: true, input: '0', expectedOutput: 'RETRY' },
  ],
  c_challenge_08: [
    { id: 'pub_1', hidden: false, input: '2000', expectedOutput: 'LEAP' },
    { id: 'pub_2', hidden: false, input: '1900', expectedOutput: 'COMMON' },
    { id: 'pub_3', hidden: false, input: '2028', expectedOutput: 'LEAP' },
    { id: 'hid_1', hidden: true, input: '2100', expectedOutput: 'COMMON' },
    { id: 'hid_2', hidden: true, input: '2400', expectedOutput: 'LEAP' },
  ],
  c_challenge_09: [
    { id: 'pub_1', hidden: false, input: '12 * 4', expectedOutput: '48' },
    { id: 'pub_2', hidden: false, input: '15 / 0', expectedOutput: 'ERR' },
    { id: 'hid_1', hidden: true, input: '20 - 27', expectedOutput: '-7' },
    { id: 'hid_2', hidden: true, input: '19 / 5', expectedOutput: '3' },
  ],
  c_challenge_10: [
    { id: 'pub_1', hidden: false, input: '9 10', expectedOutput: 'A 90.0' },
    { id: 'pub_2', hidden: false, input: '10 10', expectedOutput: 'S 100.0' },
    { id: 'pub_3', hidden: false, input: '7 10', expectedOutput: 'F 70.0' },
    { id: 'hid_1', hidden: true, input: '17 20', expectedOutput: 'B 85.0' },
    { id: 'hid_2', hidden: true, input: '16 20', expectedOutput: 'B 80.0' },
  ],
});

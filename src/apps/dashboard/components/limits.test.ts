import { describe, expect, it } from 'vitest';

import strings from '../../../strings/en-us.json';

import { type MachineLimits, automaticText, warningText } from './limits';

const limits: MachineLimits = {
    Automatic: { FilesAtOnce: 1, DecodersAtOnce: 4 },
    DriveSpeeds: { 1: 110, 2: 30, 4: 25 },
    Threads: 8,
    MemoryGb: 31,
    GraphicsCard: true
};

describe('machine limits', () => {
    it('warn only about more than the machine can take', () => {
        expect(warningText('DecodersAtOnce', 0, limits)).toBeUndefined();
        expect(warningText('DecodersAtOnce', 4, limits)).toBeUndefined();
        expect(warningText('DecodersAtOnce', 5, limits)).toEqual([ 'LimitWarningMachine', 4, 8, 31 ]);
        expect(warningText('DecodersAtOnce', NaN, limits)).toBeUndefined();
        expect(warningText('DecodersAtOnce', 5)).toBeUndefined();
    });

    it('say what was measured for the drive', () => {
        expect(warningText('FilesAtOnce', 3, limits)).toEqual([ 'LimitWarningDrive', 110, 1, 30, 2 ]);
        expect(warningText('FilesAtOnce', 8, limits)).toEqual([ 'LimitWarningDrive', 110, 1, 25, 4 ]);
        expect(warningText('FilesAtOnce', 2, { ...limits, DriveSpeeds: {} })).toEqual([ 'LimitWarningDriveUnknown' ]);
        expect(warningText('FilesAtOnce', 8, { ...limits, Automatic: { FilesAtOnce: 4 } })).toEqual([ 'LimitWarningDriveMost', 4 ]);
        expect(automaticText('FilesAtOnce', { ...limits, DriveSpeeds: {} })).toEqual([ 'LimitAutomaticUnknown', 1 ]);
    });

    it('have their texts', () => {
        const keys = [ 'LimitAutomatic', 'LimitAutomaticUnknown', 'LimitWarningMachine', 'LimitWarningDrive', 'LimitWarningDriveMost', 'LimitWarningDriveUnknown', 'LimitNoCard' ];
        expect(keys.filter(key => !(key in strings))).toEqual([]);
    });
});

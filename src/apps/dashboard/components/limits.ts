/** What the server says about the machine it runs on (Toridame/AutoConfiguration/Limits). */
export interface MachineLimits {
    /** The numbers it uses when a setting is automatic, by the name of the setting. */
    Automatic: Record<string, number>
    /** The megabytes a second the drive read, by how many files at once; empty when that is not measured yet. */
    DriveSpeeds: Record<string, number>
    Threads: number
    MemoryGb: number
    GraphicsCard: boolean
}

type Text = [ key: string, ...values: (string | number)[] ];

/** What the number is when it is left to the server. */
export const automaticText = (name: string, limits?: MachineLimits): Text | undefined => {
    const automatic = limits?.Automatic[name];
    if (!limits || !automatic) return;
    const isUnknown = name === 'FilesAtOnce' && !Object.keys(limits.DriveSpeeds).length;
    return [ isUnknown ? 'LimitAutomaticUnknown' : 'LimitAutomatic', automatic ];
};

/** Why a number is too much for the machine; nothing when it is not. */
export const warningText = (name: string, value: number, limits?: MachineLimits): Text | undefined => {
    const automatic = limits?.Automatic[name];
    if (!limits || !automatic || Number.isNaN(value) || value <= automatic) return;
    if (name !== 'FilesAtOnce') return [ 'LimitWarningMachine', automatic, limits.Threads, limits.MemoryGb ];

    const speeds = limits.DriveSpeeds;
    const measured = Object.keys(speeds).map(Number);
    if (!measured.length) return [ 'LimitWarningDriveUnknown' ];

    // The nearest number that was measured, or else the next one
    const more = measured.filter(files => files > automatic).sort((a, b) => a - b);
    const nearest = more.filter(files => files <= value).pop() ?? more[0];
    return nearest ?
        [ 'LimitWarningDrive', speeds[automatic], automatic, speeds[nearest], nearest ] :
        [ 'LimitWarningDriveMost', automatic ];
};

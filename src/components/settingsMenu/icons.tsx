/* Icons from Lucide (https://lucide.dev), ISC licence: see LICENSE-lucide.txt next to this file. */
import React, { type FC } from 'react';

const PATHS = {
    user: <><path d='M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2' /><circle cx='12' cy='7' r='4' /></>,
    users: <><path d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' /><circle cx='9' cy='7' r='4' /><path d='M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75' /></>,
    smartphone: <><rect width='14' height='20' x='5' y='2' rx='2' /><path d='M12 18h.01' /></>,
    server: <><rect width='20' height='8' x='2' y='2' rx='2' /><rect width='20' height='8' x='2' y='14' rx='2' /><path d='M6 6h.01M6 18h.01' /></>,
    logOut: <path d='M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9' />,
    power: <path d='M12 2v10M18.4 6.6a9 9 0 1 1-12.77.04' />,
    palette: <>
        <path d='M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z' />
        <circle cx='13.5' cy='6.5' r='.5' fill='currentColor' /><circle cx='17.5' cy='10.5' r='.5' fill='currentColor' /><circle cx='8.5' cy='7.5' r='.5' fill='currentColor' /><circle cx='6.5' cy='12.5' r='.5' fill='currentColor' />
    </>,
    house: <><path d='M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8' /><path d='M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' /></>,
    tag: <><path d='M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z' /><circle cx='7.5' cy='7.5' r='.5' fill='currentColor' /></>,
    sliders: <path d='M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4' />,
    play: <><circle cx='12' cy='12' r='10' /><path d='m10 8 6 4-6 4z' /></>,
    captions: <><rect width='18' height='14' x='3' y='5' rx='2' /><path d='M7 15h4M15 15h2M7 11h2M13 11h4' /></>,
    keyboard: <><rect width='20' height='16' x='2' y='4' rx='2' /><path d='M10 8h.01M12 12h.01M14 8h.01M16 12h.01M18 8h.01M6 8h.01M7 16h10M8 12h.01' /></>,
    gamepad: <><path d='M6 11h4M8 9v4M15 12h.01M18 10h.01' /><path d='M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z' /></>,
    eyeOff: <path d='M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49M14.084 14.158a3 3 0 0 1-4.242-4.242M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143M2 2l20 20' />,
    lock: <><rect width='18' height='11' x='3' y='11' rx='2' /><path d='M7 11V7a5 5 0 0 1 10 0v4' /></>,
    bookmark: <path d='m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z' />,
    catchUp: <><path d='M2 7v10M6 5v14' /><rect width='12' height='18' x='10' y='3' rx='2' /></>,
    activity: <path d='M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2' />,
    download: <path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3' />,
    devices: <><path d='M18 8V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h8M10 19v-3.96 3.15M7 19h5' /><rect width='6' height='10' x='16' y='12' rx='2' /></>,
    dashboard: <><rect width='7' height='9' x='3' y='3' rx='1' /><rect width='7' height='5' x='14' y='3' rx='1' /><rect width='7' height='9' x='14' y='12' rx='1' /><rect width='7' height='5' x='3' y='16' rx='1' /></>,
    pencil: <path d='M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497zM15 5l4 4' />,
    search: <><circle cx='11' cy='11' r='8' /><path d='m21 21-4.3-4.3' /></>,
    chevron: <path d='m9 18 6-6-6-6' />
};

export type IconName = keyof typeof PATHS;

export const Icon: FC<{ name: IconName, className?: string }> = ({ name, className }) => (
    <svg className={className} viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
        {PATHS[name]}
    </svg>
);

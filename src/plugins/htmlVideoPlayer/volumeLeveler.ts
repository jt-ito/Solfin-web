import browser from 'scripts/browser';

// Turns loud music down and quiet dialogue up. The compressors of the browser only take two channels, which would leave
// nothing of surround sound. So every speaker gets one of its own, with the sound of all speakers together on its second
// channel: a compressor turns both its channels down by the louder one, so all speakers move as one and a sound stays
// where it is in the room. An AudioWorklet could do this in one go, but browsers only have those on https.
const COMPRESSOR: DynamicsCompressorOptions = { threshold: -40, knee: 10, ratio: 3, attack: 0.004, release: 0.5 };
/** Voices are on the center speaker. This is 3 dB. */
const CENTER_GAIN = 1.41;
const CENTER = 2;
const BASS = 3;
const FOLD_GAIN = 0.707;
const SURROUND_CHANNELS = 6;

interface Leveler {
    source: MediaElementAudioSourceNode;
    input: GainNode;
    output: GainNode;
    updateVolume: () => void;
}

let context: AudioContext | undefined;
const levelers = new WeakMap<HTMLMediaElement, Leveler>();
/** What was asked for last. The browser can keep us waiting for a click before it lets us at the sound. */
const wanted = new WeakMap<HTMLMediaElement, boolean>();

/**
 * Browsers only know how to play 1, 2, 4 and 6 channels on other speakers, and leave channels out for the rest: the
 * voices of a 5.0 track, for one. For each number of channels: the channels of 5.1 (left, right, center, bass, left and
 * right surround) that each of them goes to.
 */
const PLACES_IN_5_1: Record<number, number[][]> = {
    3: [ [0], [1], [2] ],
    4: [ [0], [1], [4], [5] ],
    5: [ [0], [1], [2], [4], [5] ],
    7: [ [0], [1], [2], [3], [4], [5], [4, 5] ],
    8: [ [0], [1], [2], [3], [4], [5], [4], [5] ]
};

/** The speakers to play a number of channels on, out of those that the device has. */
function getSpeakers(channels: number, available: number) {
    if (channels >= 8 && available >= 8) return 8;
    return channels > 2 && available >= SURROUND_CHANNELS ? SURROUND_CHANNELS : 2;
}

/** Safari has no sound to give for HLS streams, and TV browsers are too slow or leave the sound to other hardware. */
export const canLevelVolume = () => (
    typeof AudioContext !== 'undefined' && !browser.safari && !browser.iOS && !browser.tv
);

/**
 * Connects the steps that even out the volume.
 * @param speakers How many channels come out: 2, 6 or 8.
 */
export function connectLeveler(ctx: BaseAudioContext, input: AudioNode, output: AudioNode, speakers: number) {
    const splitter = ctx.createChannelSplitter(Math.max(speakers, SURROUND_CHANNELS));

    if (speakers < SURROUND_CHANNELS) {
        const mix = new GainNode(ctx, { channelCount: 2, channelCountMode: 'explicit' });
        const compressor = new DynamicsCompressorNode(ctx, COMPRESSOR);
        input.connect(mix).connect(compressor).connect(output);
        // Surround sound on two speakers: the browser mixes it down, with the center at 0.707
        input.connect(splitter);
        splitter.connect(new GainNode(ctx, { gain: FOLD_GAIN * (CENTER_GAIN - 1) }), CENTER).connect(mix);
        return;
    }

    const all = new GainNode(ctx, { channelCount: 1, channelCountMode: 'explicit' });
    const merger = ctx.createChannelMerger(speakers);
    input.connect(splitter);

    for (let i = 0; i < speakers; i++) {
        const speaker = new GainNode(ctx, { gain: i === CENTER ? CENTER_GAIN : 1 });
        // Without its sign, or speakers could cancel each other out
        const loudness = new WaveShaperNode(ctx, { curve: new Float32Array([1, 0, 1]) });
        const pair = ctx.createChannelMerger(2);
        const compressor = new DynamicsCompressorNode(ctx, COMPRESSOR);
        const result = ctx.createChannelSplitter(2);

        splitter.connect(speaker, i);
        // Rumble says little about how loud something sounds
        if (i !== BASS) speaker.connect(loudness).connect(all);
        speaker.connect(pair, 0, 0);
        all.connect(pair, 0, 1);
        pair.connect(compressor).connect(result);
        result.connect(merger, 0, i);
    }

    merger.connect(output);
}

/** Puts the channels of a track where they are in 5.1 sound, and what has no speaker there into the ones next to it. */
export function arrangeAs5point1(ctx: BaseAudioContext, input: AudioNode, channels: number) {
    const splitter = ctx.createChannelSplitter(channels);
    const merger = ctx.createChannelMerger(SURROUND_CHANNELS);
    input.connect(splitter);
    PLACES_IN_5_1[channels].forEach((places, i) => {
        const gain = new GainNode(ctx, { gain: i < SURROUND_CHANNELS ? 1 : FOLD_GAIN });
        splitter.connect(gain, i);
        for (const place of places) gain.connect(merger, 0, place);
    });
    return merger;
}

function createLeveler(ctx: AudioContext, elem: HTMLMediaElement): Leveler {
    const source = ctx.createMediaElementSource(elem);
    const input = ctx.createGain();
    const output = ctx.createGain();
    output.connect(ctx.destination);

    // The volume of the player is already in the sound. It is taken out first, or turning it down would be evened out too.
    const updateVolume = () => {
        input.gain.value = elem.volume > 0 ? 1 / elem.volume : 1;
        output.gain.value = elem.volume;
    };
    elem.addEventListener('volumechange', updateVolume);

    return { source, input, output, updateVolume };
}

/**
 * Turns the even volume on or off for a video, also while it plays.
 * @param channels The channels of the audio track.
 */
export async function setVolumeLeveling(elem: HTMLMediaElement, enabled: boolean, channels = 2) {
    wanted.set(elem, enabled);
    // A video that never had this on is left alone completely
    if (!enabled && !levelers.has(elem)) return;

    context ??= new AudioContext(); // eslint-disable-line compat/compat
    // Until it runs there would be no sound at all, and it only does after the viewer has clicked something
    await context.resume();

    let leveler = levelers.get(elem);
    if (!wanted.get(elem) && !leveler) return;
    if (!leveler) {
        leveler = createLeveler(context, elem);
        levelers.set(elem, leveler);
    }

    const { source, input, output, updateVolume } = leveler;
    const { destination } = context;
    const speakers = getSpeakers(channels, destination.maxChannelCount);
    // The browser mixes everything down to two channels unless told otherwise
    if (destination.maxChannelCount >= speakers) destination.channelCount = speakers;

    // One path at a time: the old one goes with everything in it
    source.disconnect();
    input.disconnect();
    const sound = channels !== speakers && channels in PLACES_IN_5_1 ? arrangeAs5point1(context, source, channels) : source;

    if (wanted.get(elem)) {
        updateVolume();
        sound.connect(input);
        connectLeveler(context, input, output, speakers);
    } else {
        sound.connect(destination);
    }
}

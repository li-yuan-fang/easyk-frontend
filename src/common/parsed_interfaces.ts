export type {
    ParsedVideo,
    ParsedUrl
}

interface ParsedVideo {
    title: string;
    params: ParsedUrl;
}

interface ParsedUrl {
    bv: string;
    p: number;
    start_time: number;
}

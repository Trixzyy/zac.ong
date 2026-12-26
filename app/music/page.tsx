import { preconnect } from "react-dom";

import { LiveMusicProvider } from "@/components/music/live-music";
import { NowPlaying } from "@/components/music/now-playing";
import { PeriodNav } from "@/components/music/period-nav";
import { RecentTracks, RecentTracksSkeleton } from "@/components/music/recent-tracks";
import { Notice, Section } from "@/components/music/section";
import { TopAlbums, TopAlbumsSkeleton } from "@/components/music/top-albums";
import { TopArtists, TopArtistsSkeleton } from "@/components/music/top-artists";
import { Stagger, StaggerItem } from "@/components/motion";
import { PageHeader } from "@/components/page-header";
import { pageMetadata } from "@/lib/metadata";
import { isMusicConfigured } from "@/lib/music/listenbrainz";
import { parsePeriod } from "@/lib/music/periods";

const DESCRIPTION = "What’s usually playing while I build.";

export const metadata = pageMetadata({ title: "Music", description: DESCRIPTION });

interface PageProps {
    searchParams: Promise<{ period?: string | string[] }>;
}

export default async function MusicPage({ searchParams }: PageProps) {
    preconnect("https://i.scdn.co");
    const period = parsePeriod((await searchParams).period);

    return (
        <Stagger>
            <PageHeader title="Music">{DESCRIPTION}</PageHeader>
            {isMusicConfigured() ? (
                <LiveMusicProvider>
                    <NowPlaying />
                    <StaggerItem className="mt-10">
                        <PeriodNav current={period} />
                    </StaggerItem>
                    <StaggerItem as="section" className="mt-6">
                        <Section title="Top albums" suspenseKey={period} skeleton={<TopAlbumsSkeleton />}>
                            <TopAlbums period={period} />
                        </Section>
                    </StaggerItem>
                    <StaggerItem as="section" className="mt-10">
                        <Section title="Top artists" suspenseKey={period} skeleton={<TopArtistsSkeleton />}>
                            <TopArtists period={period} />
                        </Section>
                    </StaggerItem>
                    <StaggerItem as="section" className="mt-10">
                        <Section title="Recent tracks" skeleton={<RecentTracksSkeleton />}>
                            <RecentTracks />
                        </Section>
                        <p className="mt-6 text-xs text-grey-500 dark:text-grey-300">
                            Covers from Spotify and the Cover Art Archive.
                        </p>
                    </StaggerItem>
                </LiveMusicProvider>
            ) : (
                <StaggerItem className="mt-10">
                    <Notice>My listening history isn&apos;t connected yet. Check back soon.</Notice>
                </StaggerItem>
            )}
        </Stagger>
    );
}

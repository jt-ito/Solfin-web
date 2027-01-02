import { useMemo } from 'react';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { CollectionType } from '@jellyfin/sdk/lib/generated-client/models/collection-type';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CardShape } from 'components/cardbuilder/utils/shape';
import { useApi } from '../../../../../hooks/useApi';
import { addSection, getCardOptionsFromType, getItemTypesFromCollectionType, getTitleFromType, isLivetv, sortSections } from '../utils/search';
import { useArtistsSearch } from './useArtistsSearch';
import { usePeopleSearch } from './usePeopleSearch';
import { useStudiosSearch } from './useStudiosSearch';
import { useVideoSearch } from './useVideoSearch';
import { Section } from '../types';
import { useLiveTvSearch } from './useLiveTvSearch';
import { fetchItemsByType } from './fetchItemsByType';
import { useProgramsSearch } from './useProgramsSearch';
import { LIVETV_CARD_OPTIONS } from '../constants/liveTvCardOptions';

export const useSearchItems = (
    parentId?: string,
    collectionType?: CollectionType,
    searchTerm?: string
) => {
    const { data: artists, isPending: isArtistsPending } = useArtistsSearch(parentId, collectionType, searchTerm);
    const { data: people, isPending: isPeoplePending } = usePeopleSearch(parentId, collectionType, searchTerm);
    const { data: studios, isPending: isStudiosPending } = useStudiosSearch(parentId, collectionType, searchTerm);
    const { data: videos, isPending: isVideosPending } = useVideoSearch(parentId, collectionType, searchTerm);
    const { data: programs, isPending: isProgramsPending } = useProgramsSearch(parentId, collectionType, searchTerm);
    const { data: liveTvSections, isPending: isLiveTvPending } = useLiveTvSearch(parentId, collectionType, searchTerm);
    const { api, user } = useApi();
    const userId = user?.Id;
    const isLiveTvCollection = Boolean(collectionType && isLivetv(collectionType));

    const itemTypes: BaseItemKind[] = useMemo(
        () => getItemTypesFromCollectionType(collectionType),
        [ collectionType ]
    );

    const { data: mainSearchData, isPending: isMainPending } = useQuery({
        queryKey: ['Search', 'MainItems', collectionType, parentId, searchTerm],
        queryFn: ({ signal }) => fetchItemsByType(
            api!,
            userId,
            {
                includeItemTypes: itemTypes,
                parentId,
                searchTerm,
                isMissing: itemTypes.includes(BaseItemKind.Episode) && !user?.Configuration?.DisplayMissingEpisodes ? false : undefined,
                limit: 40
            },
            { signal }
        ),
        enabled: !!api && !!userId && !!searchTerm && !isLiveTvCollection,
        placeholderData: keepPreviousData,
        staleTime: 60_000
    });

    const data = useMemo(() => {
        if (isLiveTvCollection) {
            return liveTvSections ? sortSections(liveTvSections) : [];
        }

        const sections: Section[] = [];

        addSection(sections, 'Artists', artists?.Items, {
            coverImage: true
        });

        addSection(sections, 'Programs', programs?.Items, {
            ...LIVETV_CARD_OPTIONS
        });

        addSection(sections, 'People', people?.Items, {
            coverImage: true
        });

        addSection(sections, 'Studios', studios?.Items, {
            shape: CardShape.SquareOverflow
        });

        addSection(sections, 'HeaderVideos', videos?.Items, {
            showParentTitle: true
        });

        if (mainSearchData?.Items) {
            for (const itemType of itemTypes) {
                const items: BaseItemDto[] = [];
                for (const searchItem of mainSearchData.Items) {
                    if (searchItem.Type === itemType) {
                        items.push(searchItem);
                    }
                }
                addSection(sections, getTitleFromType(itemType), items, getCardOptionsFromType(itemType));
            }
        }

        return sortSections(sections);
    }, [
        artists?.Items,
        isLiveTvCollection,
        itemTypes,
        liveTvSections,
        mainSearchData?.Items,
        people?.Items,
        programs?.Items,
        studios?.Items,
        videos?.Items
    ]);

    const anyPending = isLiveTvCollection ?
        isLiveTvPending :
        (
            isMainPending
            || isArtistsPending
            || isPeoplePending
            || isStudiosPending
            || isVideosPending
            || isProgramsPending
        );

    return {
        data,
        isPending: isLiveTvCollection ?
            (data.length === 0 && isLiveTvPending) :
            (isMainPending || (data.length === 0 && anyPending))
    };
};

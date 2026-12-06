import { Catalog } from '@a2ui/web_core';
import { basicCatalog } from '@a2ui/web_core/catalogs/basic/v1';
import {
    ContinueCard,
    FeatureTile,
    IntroCarousel,
    IntroSlide,
    ResourceTile,
    SplitLayout,
    SectionHeader,
    Stack,
    StatChip,
    TileGrid,
} from './catalog/components';

/** Id every Smart Aspirant surface names in createSurface. A URN, not a URL: nothing is fetched. Bump v1 on breaking changes. */
export const APP_CATALOG_ID = 'urn:smart-aspirant:a2ui:catalog:aspirant:v1';

/** The basic A2UI components (Row, Column, Text, Button...) plus the aspirant components. */
export const appCatalog = new Catalog(
    APP_CATALOG_ID,
    '1.0',
    [
        ...basicCatalog.components.values(),
        ContinueCard,
        FeatureTile,
        ResourceTile,
        StatChip,
        SectionHeader,
        TileGrid,
        Stack,
        IntroSlide,
        IntroCarousel,
        SplitLayout,
    ] as never,
    [...basicCatalog.functions.values()],
);

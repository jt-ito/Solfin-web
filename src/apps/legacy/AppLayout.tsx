import React from 'react';
import { Outlet } from 'react-router-dom';

import AppBody from 'components/AppBody';
import CustomCss from 'components/CustomCss';
import FeaturesLayout from 'components/featuresNav/FeaturesLayout';
import ThemeCss from 'components/ThemeCss';

export default function AppLayout() {
    return (
        <>
            <AppBody>
                <FeaturesLayout topOffset='4.5em'>
                    <Outlet />
                </FeaturesLayout>
            </AppBody>
            <ThemeCss />
            <CustomCss />
        </>
    );
}

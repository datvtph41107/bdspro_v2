import { useAppSelector } from '~/redux/hooks.ts';
import { selectViewPage } from '~/redux/slices/navigation.slice.ts';
import { routeModuleForPage, sessionRestorationModule } from './routeModules.ts';
import { pages, routePublic } from '~/config/routes.config.ts';

export default function AppRoutes() {
    const viewPage = useAppSelector(selectViewPage);
    if (viewPage === routePublic.loading.id) {
        const Restoration = sessionRestorationModule.Component;
        return <Restoration />;
    }
    if (!Object.hasOwn(pages, viewPage)) return null;
    const Routes = routeModuleForPage(viewPage).Component;
    return <Routes />;
}

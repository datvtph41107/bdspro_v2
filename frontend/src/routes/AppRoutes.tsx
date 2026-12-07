import { useAppSelector } from '~/redux/hooks.ts';
import { selectViewPage } from '~/redux/slices/navigation.slice.ts';
import { routeModuleForPage } from './routeModules.ts';
import { pages } from '~/config/routes.config.ts';

export default function AppRoutes() {
    const viewPage = useAppSelector(selectViewPage);
    if (!Object.hasOwn(pages, viewPage)) return null;
    const Routes = routeModuleForPage(viewPage).Component;
    return <Routes />;
}

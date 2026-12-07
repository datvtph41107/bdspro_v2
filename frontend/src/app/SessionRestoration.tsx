import AuthLayout from '../layouts/AuthLayout/index.js';
import Loading from '../views/auth/Loading/index.js';

// An unconfirmed selected session must not mount any protected view.
// AppRoutes chooses this state before the lazy route collections are rendered.
export default function SessionRestoration() {
    return (
        <AuthLayout>
            <Loading />
        </AuthLayout>
    );
}

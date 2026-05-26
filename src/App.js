import React, { useRef } from "react";
import Header from "./Header";
import TinderCards from "./TinderCards";
import SwipeButtons from "./SwipeButtons";
import Chats from "./Chats";
import ChatScreen from "./ChatScreen";
import Login from "./Login";
import Register from "./Register";
import ForgotPassword from "./ForgotPassword";
import NotFound from "./NotFound";
import Profile from "./Profile";
import RechargeCoins from "./RechargeCoins";
import AdminPanel from "./AdminPanel";
import { AuthProvider, useAuth } from "./AuthContext";
import { BrowserRouter as Router, Switch, Route, Redirect, Link } from "react-router-dom";

function PrivateRoute({ children, ...rest }) {
    const { currentUser } = useAuth();
    return (
        <Route
            {...rest}
            render={() => currentUser ? children : <Redirect to="/login" />}
        />
    );
}

function AdminRoute({ children, ...rest }) {
    const { currentUser } = useAuth();
    return (
        <Route
            {...rest}
            render={() =>
                currentUser?.is_staff
                    ? children
                    : <Redirect to="/" />
            }
        />
    );
}

/* Banner de perfil incompleto — aparece en el home si falta foto o carrera */
function IncompleteBanner() {
    const { currentUser } = useAuth();
    if (!currentUser) return null;
    const noPhoto   = !currentUser.foto_url;
    const noCarrera = !currentUser.profile?.carrera;
    if (!noPhoto && !noCarrera) return null;

    return (
        <Link to="/profile" style={{ textDecoration: 'none' }}>
            <div className="incompleteBanner">
                <span>⚠️</span>
                <span>
                    {noPhoto ? 'Sube una foto para que te vean en el feed.' : 'Completa tu carrera en tu perfil.'}
                </span>
                <span className="incompleteBanner__cta">Ir →</span>
            </div>
        </Link>
    );
}

function HomeScreen() {
    const tinderRef = useRef();
    return (
        <>
            <Header />
            <IncompleteBanner />
            <TinderCards ref={tinderRef} />
            <SwipeButtons tinderRef={tinderRef} />
        </>
    );
}

function AppRoutes() {
    return (
        <Switch>
            <Route path="/login"            component={Login} />
            <Route path="/register"         component={Register} />
            <Route path="/forgot-password"  component={ForgotPassword} />
            <PrivateRoute path="/profile">
                <Header backButton="/" />
                <Profile />
            </PrivateRoute>
            <PrivateRoute path="/recharge">
                <Header backButton="/" />
                <RechargeCoins />
            </PrivateRoute>
            <AdminRoute path="/admin-panel">
                <Header backButton="/" />
                <AdminPanel />
            </AdminRoute>
            <PrivateRoute path="/chat/:chatId">
                <Header backButton="/chat" />
                <ChatScreen />
            </PrivateRoute>
            <PrivateRoute path="/chat">
                <Header backButton="/" />
                <Chats />
            </PrivateRoute>
            <PrivateRoute path="/">
                <HomeScreen />
            </PrivateRoute>
            <Route component={NotFound} />
        </Switch>
    );
}

function App() {
    return (
        <AuthProvider>
            <div className="App">
                <Router>
                    <AppRoutes />
                </Router>
            </div>
        </AuthProvider>
    );
}

export default App;

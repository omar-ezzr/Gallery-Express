import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CookiesProvider } from 'react-cookie';
import Create from './component/create';
import { Home } from './component/homeSite/home';
import { SignUp } from './component/Auth/SignUp';
import { SingIn } from './component/Auth/singIn';
import { Explore } from './component/explore/explore';
import { FollowingFeed } from './component/explore/FollowingFeed';
import { Rabat } from './component/explore/villes/rabat/card';
import { Casa } from './component/explore/villes/casa/card';
import { Marrakech } from './component/explore/villes/marrakech/card';
import { PostDetail } from './component/post/PostDetail';
import { MyBoards } from './component/boards/MyBoards';
import { CreateBoard } from './component/boards/CreateBoard';
import { BoardDetail } from './component/boards/BoardDetail';
import { MyPurchases } from './component/marketplace/MyPurchases';
import { MySales } from './component/marketplace/MySales';
import { CheckoutPage } from './component/marketplace/CheckoutPage';
import { PublicProfile } from './component/profile/PublicProfile';
import { EditProfile } from './component/profile/EditProfile';
import { ModerationDashboard } from './component/moderation/ModerationDashboard';
import { TermsPage, PrivacyPage, LicencePage } from './component/legal/LegalPage';
import { NotFound } from './component/notFound/NotFound';

export function AppRoutes() {
  return (
    <Routes>
      <Route path='/create' element={<Create />} />
      <Route path='/register' element={<SignUp />} />
      <Route path='/Register' element={<SignUp />} />
      <Route path='/login' element={<SingIn />} />
      <Route path='/Login' element={<SingIn />} />

      <Route path='/explore' element={<Explore />} />
      <Route path='/following' element={<FollowingFeed />} />
      <Route path='/explore/rabat' element={<Rabat />} />
      <Route path='/explore/casablanca' element={<Casa />} />
      <Route path='/explore/marrakech' element={<Marrakech />} />

      <Route path='/ExploreContry' element={<Navigate to='/explore' replace />} />
      <Route path='/ExploreRabat' element={<Navigate to='/explore/rabat' replace />} />
      <Route path='/ExploreCasa' element={<Navigate to='/explore/casablanca' replace />} />
      <Route path='/ExploreMarakkech' element={<Navigate to='/explore/marrakech' replace />} />

      <Route path='/posts/:id' element={<PostDetail />} />
      <Route path='/boards' element={<MyBoards />} />
      <Route path='/boards/new' element={<CreateBoard />} />
      <Route path='/boards/:id' element={<BoardDetail />} />
      <Route path='/purchases' element={<MyPurchases />} />
      <Route path='/sales' element={<MySales />} />
      <Route path='/checkout/:orderId' element={<CheckoutPage />} />
      <Route path='/moderation' element={<ModerationDashboard />} />
      <Route path='/terms' element={<TermsPage />} />
      <Route path='/privacy' element={<PrivacyPage />} />
      <Route path='/licence' element={<LicencePage />} />
      <Route path='/users/:id' element={<PublicProfile />} />
      <Route path='/profile/edit' element={<EditProfile />} />
      <Route path='/' element={<Home />} />
      <Route path='*' element={<NotFound />} />
    </Routes>
  );
}

function App() {
  return (
    <div>
      <CookiesProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </CookiesProvider>
    </div>
  );
}

export default App;

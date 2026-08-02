import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { CookiesProvider } from 'react-cookie';
import Create from './component/create';
import { Home } from './component/homeSite/home';
import { SingUp } from './component/Auth/singUp';
import { SingIn } from './component/Auth/singIn';
import { Explore } from './component/explore/explore';
import { Rabat } from './component/explore/villes/rabat/card';
import { Casa } from './component/explore/villes/casa/card';
import { Marakkech } from './component/explore/villes/marakkech/card';
import { PostDetail } from './component/post/PostDetail';
import { MyBoards } from './component/boards/MyBoards';
import { CreateBoard } from './component/boards/CreateBoard';
import { BoardDetail } from './component/boards/BoardDetail';
import { MyPurchases } from './component/marketplace/MyPurchases';
import { MySales } from './component/marketplace/MySales';
import { PublicProfile } from './component/profile/PublicProfile';
import { EditProfile } from './component/profile/EditProfile';
function App() {
return(
  <div>
  <CookiesProvider>
    <BrowserRouter>
      <Routes>
      <Route path='/create'  element={<Create />} /> 
      <Route path='/Register'  element={<SingUp />} /> 
      <Route path='/Login'  element={<SingIn />} /> 
      <Route path='/ExploreContry'  element={<Explore />} />
      <Route path='/ExploreRabat'  element={<Rabat />} />
      <Route path='/ExploreCasa'  element={<Casa />} />
      <Route path='/ExploreMarakkech'  element={<Marakkech />} />
      <Route path='/posts/:id' element={<PostDetail />} />
      <Route path='/boards' element={<MyBoards />} />
      <Route path='/boards/new' element={<CreateBoard />} />
      <Route path='/boards/:id' element={<BoardDetail />} />
      <Route path='/purchases' element={<MyPurchases />} />
      <Route path='/sales' element={<MySales />} />
      <Route path='/users/:id' element={<PublicProfile />} />
      <Route path='/profile/edit' element={<EditProfile />} />

      <Route path='/'  element={<Home />} />
      </Routes>
    </BrowserRouter>
  </CookiesProvider>
  </div>
)
}

export default App;

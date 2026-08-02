import { useCookies } from 'react-cookie';
import { Link, useNavigate } from 'react-router-dom';
import style from './nav.module.css';

export function Nav() {
    const [cookies, , removeCookie] = useCookies(["token"]);
    const navigate = useNavigate();

    const removeCookies = () => {
        removeCookie("token");
        window.localStorage.removeItem("userID");
        navigate("/");
    };

    return (
        <div className={style.Homenavbar}>
            <Link className={style.brand} to="/">Atlas Gallery</Link>
            <nav className={style.Nav}>
                <ul>
                    <li><Link className={style.btn} to="/">Home</Link></li>
                    {cookies.token ? (
                        <>
                            <li><Link className={style.btn} to="/boards">Boards</Link></li>
                            <li><Link className={style.btn} to="/profile/edit">Profile</Link></li>
                            <li><button type="button" className={style.btn} onClick={removeCookies}>Logout</button></li>
                        </>
                    ) : (
                        <>
                            <li><Link className={style.btn} to="/Register">Sign Up</Link></li>
                            <li><Link className={style.btn} to="/Login">Sign In</Link></li>
                        </>
                    )}
                </ul>
            </nav>
        </div>
    );
}

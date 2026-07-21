import { useState  } from 'react';
import style from './singUp.module.css';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../api/client';


export function SingUp(){
  const navigate = useNavigate()

    const[username,setUsernam]=useState("")
    const[password,setPassword]=useState("")
    const [errorMessage, setErrorMessage] = useState("")
    const onSubmit = async (e)=>{
        e.preventDefault();
      setErrorMessage("");
      try {
        const response = await apiClient.post(`/register`,{username,password});
        alert(response.data.message || "Admin created");
        navigate("/")
      } catch (error) {
        setErrorMessage(error.response?.data?.message || "Register failed");
      }

    }
       
    return( 
        
        <div className={style.body}>
    <div className={style.card}>
    <div className="card-body ">
                  <p className='fs-5'>Register</p>
    
            <form onSubmit={onSubmit}>
                  <div className="mb-3 m-2">
    {errorMessage ? <p className="text-danger">{errorMessage}</p> : null}
    
    <div className="mb-3 ">
      <label htmlFor="username" className="form-label">Username</label>
      <input type="text"
      value={username}
       onChange={e=>setUsernam(e.target.value)} className="form-control" />
      
    </div>
    
    
    <div className="mb-3">
      <label  className="form-label">Password</label>
      <input type="password" 
      value={password} htmlFor="password" onChange={e=>setPassword(e.target.value)} className="form-control" />
      <div id="password" className="form-text">We'll never share password</div>
    </div>
    
    
    <button  className="btn btn-dark w-100">Register</button>
    </div>
            </form>
            </div>
            </div>
            </div>
        );
}

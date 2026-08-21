import React, { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { login } from "../../https/index";
import { enqueueSnackbar } from "notistack";
import { useDispatch } from "react-redux";
import { setUser } from "../../redux/slices/userSlice";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import Input from "../shared/Input";
import Button from "../shared/Button";
 
const Login = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [formData, setFormData] = useState({
      email: "",
      password: "",
    });
    const [rememberMe, setRememberMe] = useState(false);

    useEffect(() => {
      const savedEmail = localStorage.getItem("paradise_inn_email");
      if (savedEmail) {
        setFormData((prev) => ({ ...prev, email: savedEmail }));
        setRememberMe(true);
      }
    }, []);
  
    const handleChange = (e) => {
      setFormData({...formData, [e.target.name]: e.target.value});
    };
  
    const handleSubmit = (e) => {
      e.preventDefault();
      loginMutation.mutate(formData);
    };

    const loginMutation = useMutation({
      mutationFn: (reqData) => login(reqData),
      onSuccess: (res) => {
          const { data } = res;
          const { _id, name, email, phone, role, roleName, permissions, outlet } = data.data;
          
          if (data.token) {
            localStorage.setItem("paradise_inn_token", data.token);
          }
          
          if (rememberMe) {
            localStorage.setItem("paradise_inn_email", email);
          } else {
            localStorage.removeItem("paradise_inn_email");
          }

          dispatch(setUser({ _id, name, email, phone, role, roleName, permissions, outlet }));
          navigate("/dashboard");
      },
      onError: (error) => {
        const { response } = error;
        enqueueSnackbar(response?.data?.message || "Login failed", { variant: "error" });
      }
    });

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <Input
        variant="glass"
        label="Username"
        placeholder="Enter your username"
        name="email"
        value={formData.email}
        onChange={handleChange}
        leftIcon={<Mail color="rgba(255,255,255,0.7)" size={20} />}
        required
      />
      
      <Input
        variant="glass"
        label="Password"
        placeholder="Enter your password"
        name="password"
        value={formData.password}
        onChange={handleChange}
        leftIcon={<Lock color="rgba(255,255,255,0.7)" size={20} />}
        isPassword
        required
      />

      <div className="flex items-center justify-between mb-8 mt-2">
        <label className="flex items-center gap-2 cursor-pointer group">
          <div className="relative flex items-center justify-center">
            <input 
              type="checkbox" 
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="peer appearance-none w-5 h-5 border border-white/20 rounded bg-white/10 checked:bg-success checked:border-success focus:ring-2 focus:ring-success/30 transition-all cursor-pointer"
            />
            <svg className="absolute w-3 h-3 text-white pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <span className="text-body2 text-white/70 group-hover:text-white transition-colors select-none">Remember Me</span>
        </label>
        
        <button 
          type="button" 
          onClick={() => enqueueSnackbar("Please contact the system administrator to reset your password.", { variant: "info" })}
          className="text-body2 font-medium text-success hover:text-white transition-colors"
        >
          Forgot Password?
        </button>
      </div>

      <Button
        type="submit"
        title="Sign In"
        loading={loginMutation.isPending}
        disabled={!formData.email || !formData.password}
        className="w-full mb-4"
      />
    </form>
  );
};

export default Login;

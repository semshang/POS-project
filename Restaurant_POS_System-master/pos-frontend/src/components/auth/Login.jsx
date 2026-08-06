import React, { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { login } from "../../https/index";
import { enqueueSnackbar } from "notistack";
import { useDispatch } from "react-redux";
import { setUser } from "../../redux/slices/userSlice";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Loader2, ArrowRight, Eye, EyeOff } from "lucide-react";
import { motion } from "framer-motion";
 
const Login = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [formData, setFormData] = useState({
      email: "",
      password: "",
    });
    const [rememberMe, setRememberMe] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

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
          const { _id, name, email, phone, role, outlet } = data.data;
          
          if (data.token) {
            localStorage.setItem("paradise_inn_token", data.token);
          }
          
          if (rememberMe) {
            localStorage.setItem("paradise_inn_email", email);
          } else {
            localStorage.removeItem("paradise_inn_email");
          }

          dispatch(setUser({ _id, name, email, phone, role }));
          navigate("/dashboard");
      },
      onError: (error) => {
        const { response } = error;
        enqueueSnackbar(response?.data?.message || "Login failed", { variant: "error" });
      }
    });

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-1">
        <label className="block text-[#0B3B2E] text-sm font-bold tracking-wide">
          Email Address
        </label>
        <div className="relative group">
          <Mail className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-[#C8A548] transition-colors" size={18} />
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="admin@paradiseinn.com"
            className="w-full pl-11 pr-4 py-3.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-900 focus:outline-none focus:border-[#0B3B2E] focus:ring-4 focus:ring-[#0B3B2E]/10 transition-all shadow-sm placeholder:text-gray-400 hover:border-gray-300"
            required
          />
        </div>
      </div>
      
      <div className="space-y-1">
        <div className="flex justify-between items-center mb-1">
          <label className="block text-[#0B3B2E] text-sm font-bold tracking-wide">
            Password
          </label>
        </div>
        <div className="relative group">
          <Lock className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-[#C8A548] transition-colors" size={18} />
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="••••••••"
            className="w-full pl-11 pr-12 py-3.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-900 focus:outline-none focus:border-[#0B3B2E] focus:ring-4 focus:ring-[#0B3B2E]/10 transition-all shadow-sm placeholder:text-gray-400 hover:border-gray-300"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3.5 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-[#0B3B2E] transition-colors focus:outline-none"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <label className="flex items-center gap-2 cursor-pointer group">
          <div className="relative flex items-center justify-center">
            <input 
              type="checkbox" 
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="peer appearance-none w-5 h-5 border border-gray-300 rounded bg-white checked:bg-[#0B3B2E] checked:border-[#0B3B2E] focus:ring-2 focus:ring-[#C8A548]/30 transition-all cursor-pointer"
            />
            <svg className="absolute w-3 h-3 text-white pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <span className="text-sm font-medium text-gray-600 group-hover:text-[#0B3B2E] transition-colors select-none">Remember Me</span>
        </label>
        
        <button 
          type="button" 
          onClick={() => enqueueSnackbar("Please contact the system administrator to reset your password.", { variant: "info" })}
          className="text-sm font-bold text-[#C8A548] hover:text-[#0B3B2E] transition-colors"
        >
          Forgot Password?
        </button>
      </div>

      <button
        type="submit"
        disabled={loginMutation.isPending}
        className="group w-full relative flex items-center justify-center gap-2 rounded-xl mt-2 py-4 min-h-[60px] text-base bg-[#0B3B2E] hover:bg-[#07241C] text-white font-bold shadow-lg shadow-[#0B3B2E]/20 transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed hover:shadow-xl hover:-translate-y-1 active:translate-y-0 active:scale-[0.98]"
      >
        {loginMutation.isPending ? (
          <>
            <Loader2 className="animate-spin" size={20} />
            Signing in...
          </>
        ) : (
          <>
            Login to Dashboard
            <motion.div
              animate={{ x: [0, 4, 0] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
            >
              <ArrowRight size={20} />
            </motion.div>
          </>
        )}
      </button>
    </form>
  );
};

export default Login;

import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { register } from "../../https/index";
import { enqueueSnackbar } from "notistack";
import { User, Mail, Lock, Phone } from "lucide-react";
import Input from "../shared/Input";
import Button from "../shared/Button";

const Register = ({ setIsRegister }) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    registerMutation.mutate(formData);
  };

  const registerMutation = useMutation({
    mutationFn: (reqData) => register(reqData),
    onSuccess: (res) => {
      enqueueSnackbar(res.data.message, { variant: "success" });
      setIsRegister(false); // Switch to login
    },
    onError: (error) => {
      enqueueSnackbar(error.response?.data?.message || "Registration failed", { variant: "error" });
    },
  });

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-2">
      <Input
        variant="glass"
        label="Full Name"
        name="name"
        value={formData.name}
        onChange={handleChange}
        placeholder="John Doe"
        leftIcon={<User color="rgba(255,255,255,0.7)" size={20} />}
        required
      />

      <Input
        variant="glass"
        label="Email Address"
        name="email"
        type="email"
        value={formData.email}
        onChange={handleChange}
        placeholder="john@example.com"
        leftIcon={<Mail color="rgba(255,255,255,0.7)" size={20} />}
        required
      />

      <Input
        variant="glass"
        label="Phone Number"
        name="phone"
        value={formData.phone}
        onChange={handleChange}
        placeholder="+971 50 000 0000"
        leftIcon={<Phone color="rgba(255,255,255,0.7)" size={20} />}
        required
      />

      <Input
        variant="glass"
        label="Password"
        name="password"
        value={formData.password}
        onChange={handleChange}
        placeholder="Create a password"
        leftIcon={<Lock color="rgba(255,255,255,0.7)" size={20} />}
        isPassword
        required
      />

      <Button
        type="submit"
        title="Sign Up"
        loading={registerMutation.isPending}
        disabled={!formData.name || !formData.email || !formData.password}
        className="w-full mt-6"
      />
    </form>
  );
};

export default Register;

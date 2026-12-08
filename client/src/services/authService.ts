
import { userApi } from "./api";

interface LoginResponse {
  success: boolean;
  message: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: "user" | "admin";
    profileImage?: string;
  };
  token: string;
}

interface RegisterResponse {
  success: boolean;
  message: string;
}

export const loginUser = async (payload: {
  email: string;
  password: string;
}) => {
  const { data } = await userApi.post<LoginResponse>(
    "/user/login",
    payload
  );

  return data;
};
// مرحله ۱: ارسال کد به ایمیل
export const requestLoginCode = async (payload: {
  email: string;
  password: string;
  mode: "user" | "admin";
}) => {
  const { data } = await userApi.post<{
    success: boolean;
    message: string;
    expiresIn?: number;
    devCode?: string;
  }>("/user/login", payload);

  return data;
};

// مرحله ۲: تایید کد
export const verifyLoginCode = async (payload: {
  email: string;
  code: string;
}) => {
  const { data } = await userApi.post<LoginResponse>(
    "/user/login/verify",
    payload
  );

  return data;
};



export const registerUser = async (payload: {
  name: string;
  email: string;
  password: string;
}) => {
  const { data } = await userApi.post<RegisterResponse>(
    "/user/register",
    payload
  );

  return data;
};









// import axios from "axios"; لوکال

// const api = axios.create({
//   baseURL: "http://localhost:3000/api/v1",
// });

// interface LoginResponse {
//   success: boolean;
//   message: string;
//   user: {
//     id: string;
//     name: string;
//     email: string;
//     role: "user" | "admin";
//   };
//   token: string;
// }

// interface RegisterResponse {
//   success: boolean;
//   message: string;
// }

// // ورود
// export const loginUser = async (payload: {
//   email: string;
//   password: string;
// }) => {
//   const { data } = await api.post<LoginResponse>(
//     "/user/login",
//     payload
//   );

//   return data;
// };

// // ثبت‌نام
// export const registerUser = async (payload: {
//   name: string;
//   email: string;
//   password: string;
// }) => {
//   const { data } = await api.post<RegisterResponse>(
//     "/user/register",
//     payload
//   );

//   return data;
// };

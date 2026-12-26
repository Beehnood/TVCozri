import { useLocation } from "react-router-dom";
import { MainLayout } from "../layouts/MainLayout";
import { Register } from "../components/Register";

export const Register_page = () => {
  return (
    <MainLayout>
      <Register isPage initialEmail={useLocation().state?.email} />
    </MainLayout>
  );
};

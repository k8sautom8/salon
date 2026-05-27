import AuthFooter from "@/components/AuthFooter";
import PasswordSignInForm from "@/components/PasswordSignInForm";
import SalonAuthLayout from "@/components/salon/SalonAuthLayout";

const AdminSignIn = () => {
  return (
    <SalonAuthLayout
      title="Admin sign in"
      subtitle="Sign in with an administrator account to manage the salon."
      footer={
        <div className="mt-4">
          <AuthFooter className="text-neutral-500" />
        </div>
      }
    >
      <PasswordSignInForm variant="salon" />
    </SalonAuthLayout>
  );
};

export default AdminSignIn;

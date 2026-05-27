import { create } from "@bufbuild/protobuf";
import { timestampDate } from "@bufbuild/protobuf/wkt";
import { LoaderIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "react-hot-toast";
import { Link, useSearchParams } from "react-router-dom";
import { setAccessToken } from "@/auth-state";
import AuthFooter from "@/components/AuthFooter";
import SalonAuthLayout, { salonAuthInputClass, salonAuthLabelClass, salonAuthPrimaryButtonClass } from "@/components/salon/SalonAuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authServiceClient, userServiceClient } from "@/connect";
import { useAuth } from "@/contexts/AuthContext";
import { useInstance } from "@/contexts/InstanceContext";
import useLoading from "@/hooks/useLoading";
import useNavigateTo from "@/hooks/useNavigateTo";
import { handleError } from "@/lib/error";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/router/routes";
import { User_Role, UserSchema } from "@/types/proto/api/v1/user_service_pb";
import { AUTH_REDIRECT_PARAM, getSafeRedirectPath } from "@/utils/auth-redirect";
import { useTranslate } from "@/utils/i18n";

const SignUp = () => {
  const t = useTranslate();
  const navigateTo = useNavigateTo();
  const actionBtnLoadingState = useLoading(false);
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { initialize: initAuth } = useAuth();
  const { generalSetting: instanceGeneralSetting, profile, initialize: initInstance } = useInstance();
  const [searchParams] = useSearchParams();
  const redirectTarget = getSafeRedirectPath(searchParams.get(AUTH_REDIRECT_PARAM));
  const signInPath = searchParams.toString() ? `${ROUTES.AUTH}?${searchParams.toString()}` : ROUTES.AUTH;
  const canUsePasswordSignUp = !instanceGeneralSetting.disallowUserRegistration && !instanceGeneralSetting.disallowPasswordAuth;

  const handleSignUpButtonClick = async () => {
    if (username === "" || password === "" || phone.trim() === "") {
      if (phone.trim() === "") {
        toast.error(t("auth.mobile-required"));
      }
      return;
    }
    if (actionBtnLoadingState.isLoading) {
      return;
    }

    try {
      actionBtnLoadingState.setLoading();
      const user = create(UserSchema, {
        username,
        password,
        phone: phone.trim(),
        email: email.trim(),
        role: User_Role.USER,
      });
      await userServiceClient.createUser({ user });
      const response = await authServiceClient.signIn({
        credentials: {
          case: "passwordCredentials",
          value: { username, password },
        },
      });
      if (response.accessToken) {
        setAccessToken(response.accessToken, response.accessTokenExpiresAt ? timestampDate(response.accessTokenExpiresAt) : undefined);
      }
      await initAuth();
      await initInstance();
      navigateTo(redirectTarget || ROUTES.HOME, { replace: true });
    } catch (error: unknown) {
      handleError(error, toast.error, {
        fallbackMessage: "Sign up failed",
      });
    }
    actionBtnLoadingState.setFinish();
  };

  return (
    <SalonAuthLayout
      title={t("common.sign-up")}
      subtitle={t("auth.create-your-account")}
      footer={
        <div className="mt-4">
          <AuthFooter className="text-neutral-500" />
        </div>
      }
    >
      {canUsePasswordSignUp ? (
        <form
          className="w-full"
          onSubmit={(e) => {
            e.preventDefault();
            void handleSignUpButtonClick();
          }}
        >
          <div className="flex w-full flex-col gap-4">
            <div className="w-full">
              <span className={salonAuthLabelClass}>{t("common.username")}</span>
              <Input
                className={cn("mt-1 w-full", salonAuthInputClass)}
                type="text"
                readOnly={actionBtnLoadingState.isLoading}
                placeholder={t("common.username")}
                value={username}
                autoComplete="username"
                autoCapitalize="off"
                spellCheck={false}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div className="w-full">
              <span className={salonAuthLabelClass}>{t("auth.mobile-number")}</span>
              <Input
                className={cn("mt-1 w-full", salonAuthInputClass)}
                type="tel"
                readOnly={actionBtnLoadingState.isLoading}
                placeholder={t("auth.mobile-number")}
                value={phone}
                autoComplete="tel"
                inputMode="tel"
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
            <div className="w-full">
              <span className={salonAuthLabelClass}>{t("auth.email-optional")}</span>
              <Input
                className={cn("mt-1 w-full", salonAuthInputClass)}
                type="email"
                readOnly={actionBtnLoadingState.isLoading}
                placeholder={t("common.email")}
                value={email}
                autoComplete="email"
                autoCapitalize="off"
                spellCheck={false}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="w-full">
              <span className={salonAuthLabelClass}>{t("common.password")}</span>
              <Input
                className={cn("mt-1 w-full", salonAuthInputClass)}
                type="password"
                readOnly={actionBtnLoadingState.isLoading}
                placeholder={t("common.password")}
                value={password}
                autoComplete="new-password"
                autoCapitalize="off"
                spellCheck={false}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>
          <Button
            type="submit"
            className={cn("mt-6", salonAuthPrimaryButtonClass)}
            disabled={actionBtnLoadingState.isLoading}
            onClick={() => void handleSignUpButtonClick()}
          >
            {t("common.sign-up")}
            {actionBtnLoadingState.isLoading && <LoaderIcon className="ml-2 size-5 animate-spin opacity-60" />}
          </Button>
        </form>
      ) : instanceGeneralSetting.disallowPasswordAuth ? (
        <p className="text-center text-neutral-600">Password sign up is not allowed.</p>
      ) : (
        <p className="text-center text-neutral-600">Sign up is not allowed.</p>
      )}

      {!profile.admin ? (
        <p className="mt-4 text-sm font-medium text-neutral-500">{t("auth.host-tip")}</p>
      ) : (
        <p className="mt-4 text-center text-sm text-neutral-600">
          {t("auth.sign-in-tip")}{" "}
          <Link to={signInPath} className="font-semibold text-[#721c80] underline-offset-2 hover:underline" viewTransition>
            {t("common.sign-in")}
          </Link>
        </p>
      )}
    </SalonAuthLayout>
  );
};

export default SignUp;

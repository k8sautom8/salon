import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Link, useSearchParams } from "react-router-dom";
import AuthFooter from "@/components/AuthFooter";
import PasswordSignInForm from "@/components/PasswordSignInForm";
import SalonAuthLayout, { salonAuthOutlineButtonClass } from "@/components/salon/SalonAuthLayout";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { identityProviderServiceClient } from "@/connect";
import { useInstance } from "@/contexts/InstanceContext";
import { absolutifyLink } from "@/helpers/utils";
import { handleError } from "@/lib/error";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/router/routes";
import { IdentityProvider, IdentityProvider_Type } from "@/types/proto/api/v1/idp_service_pb";
import { AUTH_REDIRECT_PARAM, getSafeRedirectPath } from "@/utils/auth-redirect";
import { useTranslate } from "@/utils/i18n";
import { storeOAuthState } from "@/utils/oauth";

const SignIn = () => {
  const t = useTranslate();
  const [identityProviderList, setIdentityProviderList] = useState<IdentityProvider[]>([]);
  const { generalSetting: instanceGeneralSetting } = useInstance();
  const [searchParams] = useSearchParams();
  const redirectTarget = getSafeRedirectPath(searchParams.get(AUTH_REDIRECT_PARAM));
  const signUpPath = searchParams.toString() ? `${ROUTES.AUTH}/signup?${searchParams.toString()}` : `${ROUTES.AUTH}/signup`;

  useEffect(() => {
    const fetchIdentityProviderList = async () => {
      const { identityProviders } = await identityProviderServiceClient.listIdentityProviders({});
      setIdentityProviderList(identityProviders);
    };
    fetchIdentityProviderList();
  }, []);

  const handleSignInWithIdentityProvider = async (identityProvider: IdentityProvider) => {
    if (identityProvider.type === IdentityProvider_Type.OAUTH2) {
      const redirectUri = absolutifyLink("/auth/callback");
      const oauth2Config = identityProvider.config?.config?.case === "oauth2Config" ? identityProvider.config.config.value : undefined;
      if (!oauth2Config) {
        toast.error("Identity provider configuration is invalid.");
        return;
      }

      try {
        const { state, codeChallenge } = await storeOAuthState(identityProvider.name, "signin", redirectTarget);

        let authUrl = `${oauth2Config.authUrl}?client_id=${
          oauth2Config.clientId
        }&redirect_uri=${encodeURIComponent(redirectUri)}&state=${state}&response_type=code&scope=${encodeURIComponent(
          oauth2Config.scopes.join(" "),
        )}`;

        if (codeChallenge) {
          authUrl += `&code_challenge=${codeChallenge}&code_challenge_method=S256`;
        }

        window.location.href = authUrl;
      } catch (error) {
        handleError(error, toast.error, {
          context: "Failed to initiate OAuth flow",
          fallbackMessage: "Failed to initiate sign-in. Please try again.",
        });
      }
    }
  };

  return (
    <SalonAuthLayout
      title={t("common.sign-in")}
      subtitle={t("salon.auth.sign-in-subtitle")}
      footer={
        <div className="mt-4">
          <AuthFooter className="text-neutral-500" />
        </div>
      }
    >
      {!instanceGeneralSetting.disallowPasswordAuth ? (
        <PasswordSignInForm redirectPath={redirectTarget} variant="salon" />
      ) : (
        identityProviderList.length === 0 && <p className="text-center text-neutral-600">{t("salon.auth.password-disabled")}</p>
      )}

      {!instanceGeneralSetting.disallowUserRegistration && !instanceGeneralSetting.disallowPasswordAuth && (
        <p className="mt-4 text-center text-sm text-neutral-600">
          {t("auth.sign-up-tip")}{" "}
          <Link to={signUpPath} className="font-semibold text-[#721c80] underline-offset-2 hover:underline" viewTransition>
            {t("common.sign-up")}
          </Link>
        </p>
      )}

      {identityProviderList.length > 0 && (
        <>
          {!instanceGeneralSetting.disallowPasswordAuth && (
            <div className="relative my-5 w-full">
              <Separator />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="bg-white px-2 text-xs text-neutral-500">{t("common.or")}</span>
              </div>
            </div>
          )}
          <div className="flex w-full flex-col space-y-2">
            {identityProviderList.map((identityProvider) => (
              <Button
                className={cn(salonAuthOutlineButtonClass)}
                key={identityProvider.name}
                variant="outline"
                onClick={() => handleSignInWithIdentityProvider(identityProvider)}
              >
                {t("common.sign-in-with", { provider: identityProvider.title })}
              </Button>
            ))}
          </div>
        </>
      )}
    </SalonAuthLayout>
  );
};

export default SignIn;

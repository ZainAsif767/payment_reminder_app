package com.zainasif.duewise;

import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.NoCredentialException;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

@CapacitorPlugin(name = "Identity")
public class Identity extends Plugin {
    @PluginMethod
    public void google(PluginCall call) {
        final String client = call.getString("web");
        if (client == null || client.isEmpty()) {
            call.reject("Missing client ID");
            return;
        }
        GetCredentialRequest request = new GetCredentialRequest.Builder()
            .addCredentialOption(new GetSignInWithGoogleOption.Builder(client).build()).build();
        CredentialManager.create(getActivity()).getCredentialAsync(
            getActivity(), request, null, ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override public void onResult(GetCredentialResponse response) {
                    try {
                        Credential credential = response.getCredential();
                        if (!(credential instanceof CustomCredential)
                                || !GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())) {
                            call.reject("Unexpected credential");
                            return;
                        }
                        String token = GoogleIdTokenCredential.createFrom(credential.getData()).getIdToken();
                        JSObject result = new JSObject();
                        result.put("idToken", token);
                        call.resolve(result);
                    } catch (Exception e) {
                        call.reject("Invalid credential");
                    }
                }
                @Override public void onError(GetCredentialException error) {
                    if (error instanceof GetCredentialCancellationException) {
                        call.reject("Sign-in cancelled", "GOOGLE_CANCELLED");
                    } else if (error instanceof NoCredentialException) {
                        call.reject("No Google account available", "GOOGLE_NO_ACCOUNT");
                    } else {
                        call.reject("Google sign-in unavailable", "GOOGLE_UNAVAILABLE");
                    }
                }
            });
    }
}

package com.savrul.oyun;

import androidx.core.content.ContextCompat;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

@CapacitorPlugin(name = "SavrulAuth")
public class SavrulAuthPlugin extends Plugin {
    @PluginMethod
    public void signIn(PluginCall call) {
        String nonce = call.getString("nonce"), clientId = call.getString("clientId");
        if (!"google".equals(call.getString("provider")) || nonce == null || clientId == null
                || !clientId.endsWith(".apps.googleusercontent.com")) {
            call.reject("Google", "disabled");
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                GetSignInWithGoogleOption option = new GetSignInWithGoogleOption.Builder(clientId)
                    .setNonce(nonce).build();
                GetCredentialRequest request = new GetCredentialRequest.Builder().addCredentialOption(option).build();
                CredentialManager.create(getContext()).getCredentialAsync(
                    getActivity(), request, null, ContextCompat.getMainExecutor(getContext()),
                    new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                        @Override
                        public void onResult(GetCredentialResponse response) {
                            try {
                                GoogleIdTokenCredential token = GoogleIdTokenCredential.createFrom(response.getCredential().getData());
                                JSObject result = new JSObject();
                                result.put("idToken", token.getIdToken());
                                call.resolve(result);
                            } catch (Exception invalid) {
                                call.reject("Google", "credential");
                            }
                        }

                        @Override
                        public void onError(GetCredentialException error) {
                            call.reject("Google", error instanceof GetCredentialCancellationException ? "cancel" : "credential");
                        }
                    });
            } catch (RuntimeException error) {
                call.reject("Google", "credential");
            }
        });
    }

    @PluginMethod
    public void signOut(PluginCall call) {
        CredentialManager.create(getContext()).clearCredentialStateAsync(
            new ClearCredentialStateRequest(), null, ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<Void, ClearCredentialException>() {
                @Override public void onResult(Void result) { call.resolve(); }
                @Override public void onError(ClearCredentialException error) { call.reject("Google", "credential"); }
            });
    }
}

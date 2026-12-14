package top.izuna.foliamajor;

import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

@CapacitorPlugin(name = "FoliaNode")
public class FoliaNodePlugin extends Plugin {
    // Node is off by default (weak car tablets stutter with it running); the settings
    // switch persists here because this must be known before the web layer loads.
    private static final String PREFS = "folia_node";
    private static final String KEY_ENABLED = "enabled";

    private boolean nodeEnabled() {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        return prefs.getBoolean(KEY_ENABLED, false);
    }

    @Override
    public void load() {
        if (nodeEnabled()) {
            new Thread(() -> FoliaNodeRuntime.ensureStarted(getContext()), "FoliaNodeStart").start();
        }
    }

    @PluginMethod
    public void setEnabled(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit().putBoolean(KEY_ENABLED, enabled).apply();
        if (enabled) {
            new Thread(() -> FoliaNodeRuntime.ensureStarted(getContext()), "FoliaNodeStart").start();
        }
        // Switching off cannot stop the in-process Node thread; it stops on app restart,
        // and rpc/events below refuse work while disabled.
        JSObject result = new JSObject();
        result.put("ok", true);
        result.put("enabled", enabled);
        call.resolve(result);
    }

    @PluginMethod
    public void status(PluginCall call) {
        if (!nodeEnabled()) {
            JSObject result = new JSObject();
            result.put("running", false);
            result.put("port", 0);
            result.put("error", "node-disabled");
            call.resolve(result);
            return;
        }
        try {
            call.resolve(JSObject.fromJSONObject(FoliaNodeRuntime.status(getContext())));
        } catch (Exception failure) {
            call.reject(failure.getMessage() == null ? "status failed" : failure.getMessage(), failure);
        }
    }

    @PluginMethod
    public void rpc(PluginCall call) {
        String modId = call.getString("modId", "");
        String name = call.getString("name", "");
        String argsJson = call.getString("argsJson", "[]");
        if (modId == null || modId.isEmpty() || name == null || name.isEmpty()) {
            call.reject("modId and name are required");
            return;
        }
        if (!nodeEnabled()) {
            JSObject result = new JSObject();
            result.put("ok", false);
            result.put("error", "node-disabled");
            call.resolve(result);
            return;
        }
        new Thread(() -> {
            JSONObject answer = FoliaNodeRuntime.rpc(getContext(), modId, name, argsJson);
            try {
                call.resolve(JSObject.fromJSONObject(answer));
            } catch (Exception failure) {
                call.reject(failure.getMessage() == null ? "rpc failed" : failure.getMessage(), failure);
            }
        }, "FoliaNodeRpc").start();
    }

    @PluginMethod
    public void events(PluginCall call) {
        if (!nodeEnabled()) {
            JSObject result = new JSObject();
            result.put("events", new org.json.JSONArray());
            result.put("next", call.getLong("since", 0L));
            result.put("error", "node-disabled");
            call.resolve(result);
            return;
        }
        long since = call.getLong("since", 0L);
        new Thread(() -> {
            JSONObject answer = FoliaNodeRuntime.events(getContext(), since);
            try {
                call.resolve(JSObject.fromJSONObject(answer));
            } catch (Exception failure) {
                call.reject(failure.getMessage() == null ? "events failed" : failure.getMessage(), failure);
            }
        }, "FoliaNodeEvents").start();
    }

    @PluginMethod
    public void reload(PluginCall call) {
        if (nodeEnabled()) FoliaNodeRuntime.requestReload(getContext());
        JSObject result = new JSObject();
        result.put("ok", true);
        call.resolve(result);
    }

    @PluginMethod
    public void clearData(PluginCall call) {
        String modId = call.getString("modId", "");
        if (modId == null || modId.isEmpty()) {
            call.reject("modId is required");
            return;
        }
        FoliaNodeRuntime.clearModData(getContext(), modId);
        JSObject result = new JSObject();
        result.put("ok", true);
        call.resolve(result);
    }

    @PluginMethod
    public void readData(PluginCall call) {
        String modId = call.getString("modId", "");
        String kind = call.getString("kind", "data");
        if (modId == null || modId.isEmpty()) {
            call.reject("modId is required");
            return;
        }
        JSObject result = new JSObject();
        result.put("json", FoliaNodeRuntime.readModData(getContext(), modId, kind == null ? "data" : kind));
        call.resolve(result);
    }

    @PluginMethod
    public void writeData(PluginCall call) {
        String modId = call.getString("modId", "");
        String kind = call.getString("kind", "data");
        String json = call.getString("json", "{}");
        if (modId == null || modId.isEmpty()) {
            call.reject("modId is required");
            return;
        }
        try {
            FoliaNodeRuntime.writeModData(getContext(), modId, kind == null ? "data" : kind, json);
            JSObject result = new JSObject();
            result.put("ok", true);
            call.resolve(result);
        } catch (Exception failure) {
            call.reject(failure.getMessage() == null ? "write failed" : failure.getMessage(), failure);
        }
    }

    @PluginMethod
    public void pushRuntimeSnapshot(PluginCall call) {
        String json = call.getString("json", "{}");
        try {
            FoliaNodeRuntime.writeRuntimeSnapshot(getContext(), json);
            JSObject result = new JSObject();
            result.put("ok", true);
            call.resolve(result);
        } catch (Exception failure) {
            call.reject(failure.getMessage() == null ? "snapshot write failed" : failure.getMessage(), failure);
        }
    }

    @PluginMethod
    public void modStates(PluginCall call) {
        JSObject result = new JSObject();
        result.put("json", FoliaNodeRuntime.readRuntimeState(getContext()));
        call.resolve(result);
    }
}

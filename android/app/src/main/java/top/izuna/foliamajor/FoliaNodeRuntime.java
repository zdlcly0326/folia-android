package top.izuna.foliamajor;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

/**
 * Embedded Node was removed from this custom build (it made the car cloud tablet lag).
 * This stub keeps the FoliaNode plugin surface intact so the renderer degrades gracefully:
 * status reports not running, rpc fails cleanly, events are empty, and mod data files
 * are still read/written so nothing else breaks. Source mods that need Node simply
 * stay unavailable.
 */
final class FoliaNodeRuntime {
    private FoliaNodeRuntime() {}

    static void ensureStarted(Context context) {
        // No-op: embedded Node removed.
    }

    static JSONObject status(Context context) {
        JSONObject result = new JSONObject();
        try {
            result.put("running", false);
            result.put("port", 0);
            result.put("error", "node-removed");
            result.put("version", BuildConfig.VERSION_NAME);
        } catch (Exception ignored) {
        }
        return result;
    }

    static JSONObject rpc(Context context, String modId, String name, String argsJson) {
        JSONObject answer = new JSONObject();
        try {
            answer.put("ok", false);
            answer.put("error", "node-removed");
        } catch (Exception ignored) {
        }
        return answer;
    }

    static JSONObject events(Context context, long since) {
        JSONObject answer = new JSONObject();
        try {
            answer.put("events", new JSONArray());
            answer.put("next", since);
        } catch (Exception ignored) {
        }
        return answer;
    }

    static void requestReload(Context context) {
        // No-op: nothing to reload without Node.
    }

    static void clearModData(Context context, String modId) {
        new Thread(() -> {
            try {
                File root = context.getFilesDir();
                deleteRecursive(new File(root, "node-data/mods-data/" + modId));
                deleteRecursive(new File(root, "node-data/mods-cache/" + modId));
            } catch (Exception ignored) {
            }
        }, "FoliaNodeClear").start();
    }

    static String readModData(Context context, String modId, String kind) {
        File file = new File(context.getFilesDir(), "node-data/mods-data/" + modId
                + ("secrets".equals(kind) ? "/secrets.json" : "/data.json"));
        try {
            return new String(Files.readAllBytes(file.toPath()), StandardCharsets.UTF_8);
        } catch (Exception ignored) {
            return "{}";
        }
    }

    static void writeModData(Context context, String modId, String kind, String json) throws IOException {
        File file = new File(context.getFilesDir(), "node-data/mods-data/" + modId
                + ("secrets".equals(kind) ? "/secrets.json" : "/data.json"));
        writeAtomic(file, json == null ? "{}" : json);
    }

    static void writeRuntimeSnapshot(Context context, String json) throws IOException {
        writeAtomic(new File(context.getFilesDir(), "node-data/runtime.json"), json == null ? "{}" : json);
    }

    static String readRuntimeState(Context context) {
        File file = new File(context.getFilesDir(), "node-data/mods-runtime.json");
        try {
            return new String(Files.readAllBytes(file.toPath()), StandardCharsets.UTF_8);
        } catch (Exception ignored) {
            return "{\"results\":[]}";
        }
    }

    private static void deleteRecursive(File target) throws IOException {
        if (target == null || !target.exists()) return;
        File[] children = target.listFiles();
        if (children != null) {
            for (File child : children) deleteRecursive(child);
        }
        Files.deleteIfExists(target.toPath());
    }

    private static void writeAtomic(File file, String text) throws IOException {
        File parent = file.getParentFile();
        if (parent != null) Files.createDirectories(parent.toPath());
        File tmp = new File(parent, file.getName() + ".tmp");
        try (FileOutputStream out = new FileOutputStream(tmp)) {
            out.write(text.getBytes(StandardCharsets.UTF_8));
        }
        Files.move(tmp.toPath(), file.toPath(),
                java.nio.file.StandardCopyOption.REPLACE_EXISTING);
    }
}

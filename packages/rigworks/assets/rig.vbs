Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
sh.CurrentDirectory = fso.GetParentFolderName(WScript.ScriptFullName)
' 0: hidden window, False: do not wait (rig keeps running)
sh.Run "cmd /c node index.mjs > rig.log 2>&1", 0, False

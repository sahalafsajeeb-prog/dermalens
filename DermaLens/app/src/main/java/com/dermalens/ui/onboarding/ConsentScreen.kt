package com.dermalens.ui.onboarding

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.dermalens.ui.components.Eyebrow
import com.dermalens.ui.components.Hairline
import com.dermalens.ui.components.PrimaryButton
import com.dermalens.ui.components.SecondaryButton

/** FR-01: purpose, limitations and local processing explained before any image access. */
@Composable
fun ConsentScreen(onAccept: (adultConfirmed: Boolean) -> Unit, onContinueWithoutPhotos: () -> Unit) {
    var adult by rememberSaveable { mutableStateOf(false) }
    var understood by rememberSaveable { mutableStateOf(false) }

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 24.dp, vertical = 24.dp)
    ) {
        CalmIllustration(Modifier.size(96.dp))
        Spacer(Modifier.height(28.dp))
        Eyebrow("Welcome to DermaLens")
        Text(
            "Gentle skincare guidance, worked out on your phone.",
            style = MaterialTheme.typography.displaySmall,
            color = MaterialTheme.colorScheme.onBackground,
            modifier = Modifier.semantics { heading() },
        )
        Spacer(Modifier.height(28.dp))

        Point("What it does", "Builds a simple morning and evening routine from your answers, explains ingredients, and can describe basic colour and contrast in a well-lit selfie.")
        Point("What it doesn't do", "It doesn't diagnose, name skin conditions, judge skin health or guess your skin type, age or ethnicity. Photo measurements are experimental.")
        Point("Your privacy", "Photos are processed on this phone and never uploaded. The app has no internet access. Photos aren't saved; text summaries are saved only if you choose.")

        Spacer(Modifier.height(8.dp))
        Hairline()
        Spacer(Modifier.height(12.dp))

        ConsentCheck("I am 18 or older", adult) { adult = it }
        ConsentCheck("I understand DermaLens is not a medical tool and its photo results are experimental", understood) { understood = it }

        Spacer(Modifier.height(24.dp))
        PrimaryButton("Agree and continue", onClick = { onAccept(adult) }, enabled = adult && understood)
        Spacer(Modifier.height(12.dp))
        SecondaryButton("Continue without photos", onClick = onContinueWithoutPhotos)
        Spacer(Modifier.height(12.dp))
        Text(
            "Without photos you can still use the questionnaire, routine and ingredient guide. You can change this later in Settings.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun Point(title: String, body: String) {
    Column(Modifier.padding(bottom = 20.dp)) {
        Text(title, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onBackground)
        Spacer(Modifier.height(4.dp))
        Text(body, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun ConsentCheck(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 56.dp)
            .toggleable(value = checked, onValueChange = onChange, role = Role.Checkbox)
            .padding(vertical = 4.dp),
    ) {
        Checkbox(checked = checked, onCheckedChange = null)
        Spacer(Modifier.width(12.dp))
        Text(label, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onBackground)
    }
}

/** Static line drawing: a lens ring and a leaf. Decorative, hidden from screen readers. */
@Composable
private fun CalmIllustration(modifier: Modifier = Modifier) {
    val ring = MaterialTheme.colorScheme.primary
    val leaf = MaterialTheme.colorScheme.tertiary
    Canvas(modifier) {
        val stroke = 2.5.dp.toPx()
        drawCircle(ring, radius = size.minDimension / 2 - stroke, style = Stroke(stroke))
        drawCircle(leaf.copy(alpha = 0.18f), radius = size.minDimension / 3.2f, center = Offset(size.width * 0.58f, size.height * 0.56f))
        val path = Path().apply {
            moveTo(size.width * 0.30f, size.height * 0.70f)
            cubicTo(size.width * 0.30f, size.height * 0.42f, size.width * 0.48f, size.height * 0.30f, size.width * 0.72f, size.height * 0.30f)
            cubicTo(size.width * 0.72f, size.height * 0.56f, size.width * 0.56f, size.height * 0.72f, size.width * 0.30f, size.height * 0.70f)
            close()
        }
        drawPath(path, leaf)
        drawLine(ring, Offset(size.width * 0.33f, size.height * 0.67f), Offset(size.width * 0.62f, size.height * 0.40f), strokeWidth = stroke * 0.8f)
    }
}
